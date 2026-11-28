"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BadgeCheck, GitBranch, ImageOff } from "lucide-react";
import { formatTime, shortAddr } from "@/components/ui";
import type { ProofView } from "@/lib/program";
import { supabaseAnon } from "@/lib/supabase";
import { cn } from "@/lib/cn";

/** Fetch index thumbnails for a set of sha256s (best effort). */
export function useThumbnails(shas: string[]) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const key = shas.join(",");
  useEffect(() => {
    const db = supabaseAnon();
    if (!db || shas.length === 0) return;
    let cancelled = false;
    db.from("proofs")
      .select("sha256, thumbnail_url")
      .in("sha256", shas)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const map: Record<string, string> = {};
        for (const r of data as { sha256: string; thumbnail_url: string | null }[]) {
          if (r.thumbnail_url) map[r.sha256] = r.thumbnail_url;
        }
        setThumbs(map);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return thumbs;
}

/**
 * Vertical provenance timeline, oldest (the original) first.
 * `chain` is [current, parent, …, original] as returned by fetchLineage.
 */
export function Lineage({ chain, currentSha, title = "Provenance" }: { chain: ProofView[]; currentSha?: string; title?: string }) {
  const ordered = [...chain].reverse();
  const thumbs = useThumbnails(ordered.map((p) => p.sha256));
  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-300">
        <GitBranch className="h-4 w-4 text-teal-300" /> {title}
      </div>
      <ol className="relative grid gap-3">
        <span aria-hidden className="absolute bottom-6 left-[27px] top-6 w-px bg-gradient-to-b from-verified/70 to-teal-300/70" />
        {ordered.map((p, i) => {
          const isOriginal = i === 0;
          const isCurrent = p.sha256 === currentSha;
          return (
            <motion.li
              key={p.sha256}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Link
                href={`/proof/${p.sha256}`}
                className={cn(
                  "relative flex items-center gap-3 rounded-2xl border p-2 pr-3 transition hover:bg-white/[0.04]",
                  isCurrent ? "border-teal-400/40 bg-teal-400/[0.06]" : "border-white/5",
                )}
              >
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-800">
                  {thumbs[p.sha256] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumbs[p.sha256]} alt={p.caption || "Sealed photo"} className="h-full w-full object-cover" />
                  ) : (
                    <ImageOff className="absolute inset-0 m-auto h-5 w-5 text-zinc-600" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                        isOriginal ? "bg-verified/15 text-verified" : "bg-teal-400/15 text-teal-300",
                      )}
                    >
                      {isOriginal ? "Original" : `Edit ${i}`}
                    </span>
                    {isCurrent && <span className="text-[10px] uppercase tracking-wider text-zinc-500">this file</span>}
                  </span>
                  <span className="mt-1 block truncate text-sm text-zinc-100">{p.caption || "Untitled"}</span>
                  <span className="block truncate text-xs text-zinc-500">
                    {formatTime(p.timestamp)} · {shortAddr(p.owner)}
                  </span>
                </span>
                <BadgeCheck className={cn("h-5 w-5 shrink-0", isOriginal ? "text-verified" : "text-teal-300")} />
              </Link>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
