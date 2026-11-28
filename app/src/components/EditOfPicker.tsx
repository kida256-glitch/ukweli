"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, GitBranch, ImageOff, Sparkles } from "lucide-react";
import { hamming, isPhashHex } from "@/lib/hash";
import { SIMILARITY_THRESHOLD } from "@/lib/config";
import { cn } from "@/lib/cn";

export interface ParentChoice {
  sha256: string;
  caption: string | null;
}

interface MineRow {
  sha256: string;
  phash: string;
  caption: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

/**
 * "Is this an edit of one of your sealed photos?"
 * Lists the connected wallet's sealed photos, closest perceptual match first,
 * and pre-selects the closest one if it is within the similarity threshold.
 */
export function EditOfPicker({
  owner,
  phashHex,
  shaHex,
  value,
  onChange,
  disabled,
}: {
  owner: string;
  phashHex: string;
  shaHex: string;
  value: ParentChoice | null;
  onChange: (v: ParentChoice | null) => void;
  disabled?: boolean;
}) {
  const [rows, setRows] = useState<(MineRow & { distance: number })[] | null>(null);
  const autoPicked = useRef(false);

  useEffect(() => {
    let cancelled = false;
    autoPicked.current = false;
    fetch(`/api/mine?owner=${owner}`)
      .then((r) => r.json())
      .then((d: { proofs?: MineRow[] }) => {
        if (cancelled) return;
        const list = (d.proofs ?? [])
          .filter((p) => p.sha256 !== shaHex && isPhashHex(p.phash))
          .map((p) => ({ ...p, distance: hamming(phashHex, p.phash) }))
          .sort((a, b) => a.distance - b.distance);
        setRows(list);
        if (!autoPicked.current && list[0] && list[0].distance <= SIMILARITY_THRESHOLD) {
          autoPicked.current = true;
          onChange({ sha256: list[0].sha256, caption: list[0].caption });
        }
      })
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, phashHex, shaHex]);

  if (!rows || rows.length === 0) return null;
  const suggested = rows[0].distance <= SIMILARITY_THRESHOLD;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-3xl border p-4 transition-colors",
        value ? "border-teal-400/40 bg-teal-400/[0.05]" : "border-white/10 bg-zinc-900/50",
      )}
    >
      <div className="mb-1 flex items-center gap-2 text-sm font-medium text-zinc-100">
        <GitBranch className="h-4 w-4 text-teal-300" />
        {suggested ? "This looks like an edit of your photo" : "Is this an edit of one of your photos?"}
      </div>
      <p className="mb-3 text-xs text-zinc-400">
        Link it to the original and it verifies as a <span className="text-teal-300">verified edit</span> instead of
        an unexplained copy. Only you can do this, because you sealed the original.
      </p>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          className={cn(
            "flex h-28 w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border text-center text-xs transition",
            !value ? "border-verified/60 bg-verified/10 text-emerald-200" : "border-white/10 text-zinc-400 hover:bg-white/5",
          )}
        >
          <Sparkles className="h-5 w-5" />
          New original
        </button>
        {rows.slice(0, 12).map((r) => {
          const selected = value?.sha256 === r.sha256;
          const pct = Math.round(((64 - r.distance) / 64) * 100);
          const close = r.distance <= SIMILARITY_THRESHOLD;
          return (
            <button
              key={r.sha256}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ sha256: r.sha256, caption: r.caption })}
              className={cn(
                "relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl border text-left transition",
                selected ? "border-teal-300 ring-2 ring-teal-300/40" : "border-white/10 hover:border-white/30",
              )}
              title={r.caption || "Untitled"}
            >
              {r.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.thumbnail_url} alt={r.caption || "Your sealed photo"} className="h-full w-full object-cover" />
              ) : (
                <ImageOff className="absolute inset-0 m-auto h-5 w-5 text-zinc-600" />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-1.5 pt-5">
                <span className="block truncate text-[10px] text-white">{r.caption || "Untitled"}</span>
                <span className={cn("block text-[10px] font-semibold", close ? "text-teal-300" : "text-zinc-400")}>
                  {pct}% match
                </span>
              </span>
              {selected && (
                <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-teal-300 text-teal-950">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
