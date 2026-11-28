import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface ProofRow {
  id: string;
  sha256: string;
  phash: string;
  owner: string;
  pda: string;
  tx_signature: string;
  caption: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export const THUMBNAIL_BUCKET = "thumbnails";

/** Read-only client (anon key, RLS allows public SELECT). */
export function supabaseAnon(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Server-only privileged client. Never import from client components. */
export function supabaseService(): SupabaseClient | null {
  if (typeof window !== "undefined") throw new Error("supabaseService is server-only");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
