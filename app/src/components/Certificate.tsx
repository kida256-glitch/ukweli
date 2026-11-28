"use client";

import type { ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import { ExternalLink, GitBranch } from "lucide-react";
import { KV, formatTime, shortAddr } from "@/components/ui";
import { Logo } from "@/components/Logo";
import type { ProofView } from "@/lib/program";
import { explorerAddress, explorerTx } from "@/lib/config";

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200">
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

/** Certificate-style card for an on-chain proof. */
export function Certificate({
  proof,
  imageUrl,
  txSignature,
  shareUrl,
  editOf,
}: {
  proof: ProofView;
  imageUrl?: string | null;
  txSignature?: string | null;
  shareUrl?: string;
  /** Set when this proof is a verified edit of another sealed photo. */
  editOf?: { sha256: string; caption: string | null };
}) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-emerald-400/25 bg-zinc-950/80 shadow-[0_0_80px_-30px_rgba(34,197,94,0.7)]">
      {/* guilloché-ish pattern */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
        <defs>
          <pattern id="guilloche" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="12" cy="12" r="10" fill="none" stroke="#34d399" strokeWidth="0.6" />
            <circle cx="0" cy="0" r="10" fill="none" stroke="#34d399" strokeWidth="0.6" />
            <circle cx="24" cy="24" r="10" fill="none" stroke="#34d399" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#guilloche)" />
      </svg>

      <div className="relative flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-500">Ukweli</div>
            <div className="text-sm font-semibold">{editOf ? "Certificate of verified edit" : "Certificate of origin"}</div>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
          Solana devnet
        </span>
      </div>

      {imageUrl && (
        <div className="relative border-b border-white/10 bg-black/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt={proof.caption || "Sealed photo"} className="max-h-[46vh] w-full object-contain" />
          <div className="absolute bottom-4 right-4 animate-stamp rounded-xl border-2 border-verified bg-zinc-950/75 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-verified shadow-[0_0_30px_-6px_rgba(34,197,94,0.9)] backdrop-blur">
            Sealed ✓
          </div>
        </div>
      )}

      <div className="relative grid gap-5 p-5 sm:grid-cols-[1fr_auto]">
        <dl className="divide-y divide-white/5">
          {proof.caption && <KV k="Caption" v={<span className="font-medium">{proof.caption}</span>} />}
          {editOf && (
            <KV
              k="Edit of"
              v={
                <Link href={`/proof/${editOf.sha256}`} className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200">
                  <GitBranch className="h-3.5 w-3.5" /> {editOf.caption || "Original photo"}
                </Link>
              }
            />
          )}
          <KV k="Sealed by" v={<ExtLink href={explorerAddress(proof.owner)}>{shortAddr(proof.owner, 6)}</ExtLink>} mono />
          <KV k="Sealed at" v={formatTime(proof.timestamp)} />
          <KV k="Slot" v={proof.slot.toLocaleString()} mono />
          <KV k="Proof account" v={<ExtLink href={explorerAddress(proof.pda)}>{shortAddr(proof.pda, 6)}</ExtLink>} mono />
          {txSignature && (
            <KV k="Transaction" v={<ExtLink href={explorerTx(txSignature)}>{shortAddr(txSignature, 6)}</ExtLink>} mono />
          )}
        </dl>
        {shareUrl && (
          <div className="flex flex-col items-center gap-2 self-start justify-self-center rounded-2xl bg-white p-3">
            <QRCodeSVG value={shareUrl} size={132} />
            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-600">Scan to verify</span>
          </div>
        )}
      </div>
    </div>
  );
}
