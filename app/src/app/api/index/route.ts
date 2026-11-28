import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { getConnection, getProgram, toProofView } from "@/lib/program";
import { derivePda, hexToBytes, isSha256Hex } from "@/lib/hash";
import { PROGRAM_ID } from "@/lib/config";
import { supabaseService, THUMBNAIL_BUCKET, type ProofRow } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_THUMB_BYTES = 250 * 1024;
const MAX_THUMB_DIM = 400;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const bad = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * POST /api/index  { sha256, txSignature, thumbnail? }
 * Indexes an on-chain proof into Supabase. Everything except the thumbnail is
 * read from chain, so clients cannot inject fake owners/hashes/captions.
 */
export async function POST(req: Request) {
  let body: { sha256?: unknown; txSignature?: unknown; thumbnail?: unknown };
  try {
    body = await req.json();
  } catch {
    return bad(400, "Invalid JSON");
  }

  const sha = typeof body.sha256 === "string" ? body.sha256.toLowerCase() : "";
  const txSignature = typeof body.txSignature === "string" ? body.txSignature : "";
  if (!isSha256Hex(sha)) return bad(400, "sha256 must be 64 hex chars");
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(txSignature)) return bad(400, "Invalid txSignature");

  const db = supabaseService();
  if (!db) return bad(503, "Supabase is not configured on the server");

  // 1. Read the proof from chain (source of truth). Retry briefly for RPC lag.
  const connection = getConnection("confirmed");
  const program = getProgram(connection);
  const shaBytes = hexToBytes(sha);
  const [pda] = derivePda(shaBytes, PROGRAM_ID);

  let account = null;
  for (let i = 0; i < 4 && !account; i++) {
    try {
      account = await program.account.proof.fetchNullable(pda);
    } catch (e) {
      console.error("fetch proof failed", e);
    }
    if (!account) await sleep(1000);
  }
  if (!account) return bad(404, "No proof account on-chain for this sha256");
  const proof = toProofView(pda, account);
  if (proof.sha256 !== sha) return bad(409, "On-chain hash mismatch");

  // 2. Check the transaction succeeded and touched this PDA.
  let txOk = false;
  for (let i = 0; i < 4 && !txOk; i++) {
    try {
      const tx = await connection.getTransaction(txSignature, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      });
      if (tx) {
        if (tx.meta?.err) return bad(409, "Transaction failed on-chain");
        const keys = tx.transaction.message.getAccountKeys().staticAccountKeys;
        if (!keys.some((k: PublicKey) => k.equals(pda))) return bad(409, "Transaction does not reference this proof");
        txOk = true;
        break;
      }
    } catch (e) {
      console.error("getTransaction failed", e);
    }
    await sleep(1000);
  }
  if (!txOk) return bad(404, "Transaction not found yet, retry shortly");

  // 3. Idempotent: already indexed?
  const existing = await db.from("proofs").select("*").eq("sha256", sha).maybeSingle();
  if (existing.data) return NextResponse.json({ proof: existing.data as ProofRow, alreadyIndexed: true });

  // 4. Optional thumbnail upload.
  let thumbnailUrl: string | null = null;
  if (typeof body.thumbnail === "string" && body.thumbnail.length > 0) {
    const thumb = decodeJpeg(body.thumbnail);
    if ("error" in thumb) return bad(400, thumb.error);
    const path = `${sha}.jpg`;
    const up = await db.storage.from(THUMBNAIL_BUCKET).upload(path, thumb.bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
    if (up.error) {
      console.error("thumbnail upload failed", up.error);
    } else {
      thumbnailUrl = db.storage.from(THUMBNAIL_BUCKET).getPublicUrl(path).data.publicUrl;
    }
  }

  // 5. Insert using on-chain values only.
  const row = {
    sha256: proof.sha256,
    phash: proof.phash,
    owner: proof.owner,
    pda: proof.pda,
    tx_signature: txSignature,
    caption: proof.caption || null,
    thumbnail_url: thumbnailUrl,
    created_at: new Date(proof.timestamp * 1000).toISOString(),
  };
  const ins = await db.from("proofs").upsert(row, { onConflict: "sha256", ignoreDuplicates: true }).select().maybeSingle();
  if (ins.error) {
    console.error("insert failed", ins.error);
    return bad(500, "Failed to index proof");
  }
  return NextResponse.json({ proof: ins.data ?? row });
}

function decodeJpeg(input: string): { bytes: Buffer } | { error: string } {
  const b64 = input.startsWith("data:") ? input.slice(input.indexOf(",") + 1) : input;
  if (b64.length > Math.ceil((MAX_THUMB_BYTES * 4) / 3) + 8) return { error: "Thumbnail too large" };
  const bytes = Buffer.from(b64, "base64");
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return { error: "Thumbnail must be a JPEG" };
  }
  if (bytes.length > MAX_THUMB_BYTES) return { error: "Thumbnail too large" };
  const dims = jpegSize(bytes);
  if (!dims) return { error: "Unreadable JPEG" };
  if (dims.width > MAX_THUMB_DIM || dims.height > MAX_THUMB_DIM) return { error: "Thumbnail must be at most 400px" };
  return { bytes };
}

/** Minimal JPEG SOFn parser for width/height. */
function jpegSize(buf: Buffer): { width: number; height: number } | null {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const len = buf.readUInt16BE(i + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}
