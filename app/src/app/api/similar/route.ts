import { NextResponse } from "next/server";
import { hamming, isPhashHex } from "@/lib/hash";
import { SIMILARITY_THRESHOLD } from "@/lib/config";
import { supabaseAnon, type ProofRow } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE = 1000;
const MAX_ROWS = 20000;

/** GET /api/similar?phash=HEX → top 5 indexed proofs with Hamming distance <= 12. */
export async function GET(req: Request) {
  const phash = (new URL(req.url).searchParams.get("phash") || "").toLowerCase();
  if (!isPhashHex(phash)) return NextResponse.json({ error: "phash must be 16 hex chars" }, { status: 400 });

  const db = supabaseAnon();
  if (!db) return NextResponse.json({ matches: [], warning: "Supabase not configured" });

  const matches: (ProofRow & { distance: number })[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await db
      .from("proofs")
      .select("id, sha256, phash, owner, pda, tx_signature, caption, thumbnail_url, created_at")
      .order("created_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) return NextResponse.json({ error: "Index query failed" }, { status: 500 });
    for (const row of (data ?? []) as ProofRow[]) {
      if (!isPhashHex(row.phash)) continue;
      const distance = hamming(phash, row.phash);
      if (distance <= SIMILARITY_THRESHOLD) matches.push({ ...row, distance });
    }
    if (!data || data.length < PAGE) break;
  }

  matches.sort((a, b) => a.distance - b.distance || b.created_at.localeCompare(a.created_at));
  return NextResponse.json({ matches: matches.slice(0, 5) });
}
