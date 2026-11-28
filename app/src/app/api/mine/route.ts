import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { supabaseAnon } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/mine?owner=<base58 pubkey> → photos this wallet has sealed (from the index).
 * Used to suggest the parent when sealing a verified edit. The program itself
 * enforces that the parent really belongs to the signer.
 */
export async function GET(req: Request) {
  const owner = new URL(req.url).searchParams.get("owner") || "";
  try {
    new PublicKey(owner);
  } catch {
    return NextResponse.json({ error: "owner must be a base58 public key" }, { status: 400 });
  }
  const db = supabaseAnon();
  if (!db) return NextResponse.json({ proofs: [] });
  const { data, error } = await db
    .from("proofs")
    .select("sha256, phash, caption, thumbnail_url, created_at")
    .eq("owner", owner)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: "Index query failed" }, { status: 500 });
  return NextResponse.json({ proofs: data ?? [] });
}
