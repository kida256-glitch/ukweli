import { NextResponse } from "next/server";
import { supabaseAnon } from "@/lib/supabase";

export const runtime = "nodejs";
export const revalidate = 30;

/** GET /api/recent → latest indexed proofs (with thumbnails) for the landing page feed. */
export async function GET() {
  const db = supabaseAnon();
  if (!db) return NextResponse.json({ proofs: [] });
  const { data, error } = await db
    .from("proofs")
    .select("sha256, owner, caption, thumbnail_url, created_at")
    .not("thumbnail_url", "is", null)
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) return NextResponse.json({ proofs: [] });
  return NextResponse.json({ proofs: data ?? [] });
}
