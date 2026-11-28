"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, Camera, Fingerprint } from "lucide-react";
import { Marquee } from "@/components/fx";

/** Animated "scanner" card used as the hero visual. */
export function ScanCard() {
  const [hash, setHash] = useState("e6673a96fbdf62df900251a49a45665a");
  useEffect(() => {
    const hex = "0123456789abcdef";
    let n = 0;
    const t = setInterval(() => {
      n++;
      if (n % 40 < 26) {
        setHash(Array.from({ length: 32 }, () => hex[Math.floor(Math.random() * 16)]).join(""));
      } else {
        setHash("e6673a96fbdf62df900251a49a45665a");
      }
    }, 90);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-sm animate-float">
      {/* glow */}
      <div className="absolute -inset-6 rounded-[2.5rem] bg-emerald-500/20 blur-3xl" aria-hidden />
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-900/80 p-3 shadow-2xl backdrop-blur">
        {/* "photo" */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
          <svg viewBox="0 0 400 500" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0f3d2e" />
                <stop offset="0.55" stopColor="#f59e0b" stopOpacity="0.55" />
                <stop offset="1" stopColor="#7c2d12" />
              </linearGradient>
            </defs>
            <rect width="400" height="500" fill="url(#sky)" />
            <circle cx="270" cy="230" r="56" fill="#fde68a" opacity="0.9" />
            <path d="M0 330 Q90 260 180 320 T400 300 V500 H0Z" fill="#14532d" />
            <path d="M0 380 Q120 320 240 380 T400 370 V500 H0Z" fill="#052e16" />
            <path d="M60 500 L70 360 L80 500 M120 500 L128 390 L136 500 M300 500 L312 350 L324 500" stroke="#022c22" strokeWidth="6" />
          </svg>
          {/* corner brackets */}
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-l-2 border-b-2", "right-3 bottom-3 border-r-2 border-b-2"].map(
            (c) => (
              <span key={c} className={`absolute h-6 w-6 rounded-[6px] border-emerald-300/90 ${c}`} aria-hidden />
            ),
          )}
          {/* scan line */}
          <div className="absolute inset-x-3 h-16 -translate-y-1/2 animate-scan" aria-hidden>
            <div className="h-full w-full bg-gradient-to-b from-transparent via-emerald-300/25 to-transparent" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-300 shadow-[0_0_12px_2px_rgba(110,231,183,0.8)]" />
          </div>
          {/* stamp */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 -rotate-[8deg] whitespace-nowrap rounded-xl border-2 border-verified bg-zinc-950/70 px-4 py-2 text-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-verified shadow-[0_0_30px_-6px_rgba(34,197,94,0.9)] backdrop-blur">
            Verified original
          </div>
        </div>
        {/* readout */}
        <div className="mt-3 space-y-2 px-1 pb-1">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <Fingerprint className="h-3.5 w-3.5 text-verified" /> SHA-256
            </span>
            <span>slot 527,218,404</span>
          </div>
          <div className="truncate font-mono text-xs text-emerald-300/90">{hash}…</div>
        </div>
      </div>

      {/* floating chips */}
      <div className="absolute -left-6 top-16 hidden rounded-2xl border border-white/10 bg-zinc-900/90 px-3 py-2 text-xs shadow-xl backdrop-blur sm:block">
        <div className="text-zinc-500">Sealed by</div>
        <div className="font-mono text-zinc-200">EHTo…F4su</div>
      </div>
      <div className="absolute -right-5 top-1/2 hidden items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/90 px-3 py-2 text-xs shadow-xl backdrop-blur sm:flex">
        <BadgeCheck className="h-4 w-4 text-verified" />
        <span className="text-zinc-200">On-chain · immutable</span>
      </div>
    </div>
  );
}

interface RecentProof {
  sha256: string;
  owner: string;
  caption: string | null;
  thumbnail_url: string;
  created_at: string;
}

function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Live marquee of recently sealed photos (real data from the index). */
export function RecentSeals() {
  const [proofs, setProofs] = useState<RecentProof[] | null>(null);
  useEffect(() => {
    fetch("/api/recent")
      .then((r) => r.json())
      .then((d) => setProofs(d.proofs ?? []))
      .catch(() => setProofs([]));
  }, []);

  if (!proofs || proofs.length === 0) return null;

  const cards = (list: RecentProof[], keyPrefix = "") =>
    list.map((p, i) => <SealTile key={`${keyPrefix}${p.sha256}-${i}`} p={p} />);

  return (
    <section className="mx-auto max-w-6xl px-5">
      <div className="mb-5 flex items-center gap-2 text-sm text-zinc-400">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-verified opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-verified" />
        </span>
        Recently sealed on Solana
      </div>
      {proofs.length >= 4 ? (
        <Marquee duration={Math.max(24, proofs.length * 6)}>{cards(proofs)}</Marquee>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {cards(proofs)}
          <Link
            href="/capture"
            className="group/item grid h-44 w-36 shrink-0 place-items-center rounded-2xl border border-dashed border-emerald-400/40 bg-emerald-400/[0.04] p-4 text-center transition hover:bg-emerald-400/10"
          >
            <span className="flex flex-col items-center gap-2 text-sm text-emerald-200">
              <Camera className="h-6 w-6 text-verified transition-transform group-hover/item:scale-110" />
              Seal yours next
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}

function SealTile({ p }: { p: RecentProof }) {
  return (
    <Link
      href={`/proof/${p.sha256}`}
      className="group/item relative block h-44 w-36 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={p.thumbnail_url}
        alt={p.caption || "Sealed photo"}
        loading="lazy"
        className="h-full w-full object-cover transition duration-500 group-hover/item:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2.5 pt-8">
        <div className="truncate text-xs font-medium text-white">{p.caption || "Untitled"}</div>
        <div className="flex items-center gap-1 text-[10px] text-emerald-300">
          <BadgeCheck className="h-3 w-3" /> {timeAgo(p.created_at)}
        </div>
      </div>
    </Link>
  );
}
