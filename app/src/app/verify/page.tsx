"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useConnection } from "@solana/wallet-adapter-react";
import { motion } from "motion/react";
import { ArrowRight, RotateCcw, ScanSearch } from "lucide-react";
import {
  DropZone,
  ErrorBox,
  HashChip,
  KV,
  PageShell,
  PageTitle,
  ScanPreview,
  StepList,
  formatTime,
  shortAddr,
  type StepState,
} from "@/components/ui";
import { ShimmerButton } from "@/components/fx";
import { VerdictBanner } from "@/components/Verdict";
import { fingerprint, type Fingerprint } from "@/lib/fingerprint";
import { hexToBytes } from "@/lib/hash";
import { fetchLineage, fetchProofBySha, type ProofView } from "@/lib/program";
import { Lineage } from "@/components/Lineage";
import { explorerAddress } from "@/lib/config";
import type { ProofRow } from "@/lib/supabase";

type Result =
  | { kind: "verified"; proof: ProofView }
  | { kind: "edit"; proof: ProofView; chain: ProofView[] }
  | { kind: "modified"; proof: ProofView; match: ProofRow & { distance: number } }
  | { kind: "unknown" };

type Phase = "idle" | "hash" | "exact" | "similar" | "done";

export default function VerifyPage() {
  const { connection } = useConnection();
  const [preview, setPreview] = useState<string | null>(null);
  const [fp, setFp] = useState<Fingerprint | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function onPick(file: File) {
    setError(null);
    setResult(null);
    setFp(null);
    setPreview(URL.createObjectURL(file));
    try {
      setPhase("hash");
      const [f] = await Promise.all([fingerprint(file), new Promise((r) => setTimeout(r, 700))]);
      setFp(f);

      setPhase("exact");
      const exact = await fetchProofBySha(connection, f.shaBytes);
      if (exact) {
        const chain = await fetchLineage(connection, exact).catch(() => [exact]);
        setResult(chain.length > 1 ? { kind: "edit", proof: exact, chain } : { kind: "verified", proof: exact });
        return;
      }

      setPhase("similar");
      const res = await fetch(`/api/similar?phash=${f.phashHex}`);
      const body = (await res.json()) as { matches?: (ProofRow & { distance: number })[] };
      for (const match of body.matches ?? []) {
        // Index is only a hint: confirm the candidate against the chain.
        const onChain = await fetchProofBySha(connection, hexToBytes(match.sha256)).catch(() => null);
        if (onChain && onChain.phash === match.phash) {
          setResult({ kind: "modified", proof: onChain, match });
          return;
        }
      }
      setResult({ kind: "unknown" });
    } catch (e) {
      console.error(e);
      setError("Could not check this image. Make sure it's a JPEG or PNG and try again.");
    } finally {
      setPhase("done");
    }
  }

  function reset() {
    setPreview(null);
    setFp(null);
    setResult(null);
    setError(null);
    setPhase("idle");
  }

  const order: Phase[] = ["hash", "exact", "similar", "done"];
  const stateOf = (p: Phase): StepState => {
    if (phase === "done") {
      if (p === "similar" && (result?.kind === "verified" || result?.kind === "edit")) return "todo";
      return "done";
    }
    const cur = order.indexOf(phase);
    const idx = order.indexOf(p);
    return idx < cur ? "done" : idx === cur ? "active" : "todo";
  };
  const busy = phase === "hash" || phase === "exact" || phase === "similar";

  return (
    <PageShell>
      <PageTitle
        icon={<ScanSearch className="h-6 w-6" />}
        title="Verify an image"
        subtitle="Checked on your device against Solana. No wallet needed, and the image never leaves your device."
      />

      {!preview && <DropZone onPick={onPick} title="Drop an image to verify" cameraLabel="Photograph something" />}

      {preview && <ScanPreview src={preview} scanning={busy} alt="Image being verified" />}

      {phase !== "idle" && !error && (
        <StepList
          steps={[
            { label: "Fingerprinting on your device", state: stateOf("hash") },
            { label: "Looking for an exact match on Solana", state: stateOf("exact") },
            { label: "Searching for similar sealed photos", state: stateOf("similar") },
          ]}
        />
      )}

      {error && <ErrorBox message={error} />}

      {result?.kind === "verified" && (
        <VerdictBanner kind="verified">
          <ProofDetails proof={result.proof} />
        </VerdictBanner>
      )}

      {result?.kind === "edit" && (
        <VerdictBanner kind="edit">
          <div className="grid gap-3">
            <Lineage chain={result.chain} currentSha={result.proof.sha256} />
            <ProofDetails proof={result.proof} />
          </div>
        </VerdictBanner>
      )}

      {result?.kind === "modified" && (
        <VerdictBanner kind="modified">
          <SimilarityMeter distance={result.match.distance} />
          {result.match.thumbnail_url && preview && (
            <div className="mb-4 grid grid-cols-2 gap-3">
              <figure className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Your image" className="aspect-square w-full object-cover" />
                <figcaption className="px-3 py-2 text-xs text-zinc-400">Your image</figcaption>
              </figure>
              <figure className="overflow-hidden rounded-2xl border border-verified/40 bg-black/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result.match.thumbnail_url} alt="Sealed original" className="aspect-square w-full object-cover" />
                <figcaption className="px-3 py-2 text-xs text-emerald-300">Sealed original</figcaption>
              </figure>
            </div>
          )}
          <ProofDetails proof={result.proof} />
        </VerdictBanner>
      )}

      {result?.kind === "unknown" && (
        <VerdictBanner kind="unknown">
          <p className="text-sm text-zinc-400">
            This doesn&apos;t mean the image is fake, only that nobody sealed it with Ukweli. Ask the source for the
            original or a proof link.
          </p>
        </VerdictBanner>
      )}

      {fp && !busy && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-3">
          <HashChip label="SHA-256 · exact fingerprint" value={fp.shaHex} />
          <HashChip label="dHash · perceptual fingerprint" value={fp.phashHex} />
        </motion.div>
      )}

      {preview && !busy && (
        <ShimmerButton variant="ghost" onClick={reset} className="w-full">
          <RotateCcw className="h-5 w-5" /> Verify another image
        </ShimmerButton>
      )}
    </PageShell>
  );
}

function SimilarityMeter({ distance }: { distance: number }) {
  const pct = Math.round(((64 - distance) / 64) * 100);
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="text-zinc-300">Visual match</span>
        <span className="font-mono text-modified">
          {pct}% <span className="text-zinc-500">· {distance}/64 bits differ</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </div>
    </div>
  );
}

function ProofDetails({ proof }: { proof: ProofView }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-2">
      <dl className="divide-y divide-white/5">
        <KV
          k="Sealed by"
          v={
            <a className="text-emerald-300 hover:text-emerald-200" href={explorerAddress(proof.owner)} target="_blank" rel="noreferrer">
              {shortAddr(proof.owner, 6)}
            </a>
          }
          mono
        />
        <KV k="Sealed at" v={formatTime(proof.timestamp)} />
        {proof.caption && <KV k="Caption" v={proof.caption} />}
        <KV k="Slot" v={proof.slot.toLocaleString()} mono />
      </dl>
      <Link
        href={`/proof/${proof.sha256}`}
        className="group my-2 inline-flex items-center gap-1 text-sm font-medium text-emerald-300 hover:text-emerald-200"
      >
        View certificate <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
