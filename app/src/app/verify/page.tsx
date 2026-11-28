"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useConnection } from "@solana/wallet-adapter-react";
import { Card, ErrorBox, ImagePicker, KV, Spinner, formatTime, shortAddr } from "@/components/ui";
import { VerdictBanner } from "@/components/Verdict";
import { fingerprint, type Fingerprint } from "@/lib/fingerprint";
import { hexToBytes } from "@/lib/hash";
import { fetchProofBySha, type ProofView } from "@/lib/program";
import { explorerAddress } from "@/lib/config";
import type { ProofRow } from "@/lib/supabase";

type Result =
  | { kind: "verified"; proof: ProofView }
  | { kind: "modified"; proof: ProofView; match: ProofRow & { distance: number } }
  | { kind: "unknown" };

export default function VerifyPage() {
  const { connection } = useConnection();
  const [preview, setPreview] = useState<string | null>(null);
  const [fp, setFp] = useState<Fingerprint | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function onPick(file: File) {
    setError(null);
    setResult(null);
    setFp(null);
    setPreview(URL.createObjectURL(file));
    try {
      setStatus("Fingerprinting on your device…");
      const f = await fingerprint(file);
      setFp(f);

      setStatus("Looking for an exact match on Solana…");
      const exact = await fetchProofBySha(connection, f.shaBytes);
      if (exact) {
        setResult({ kind: "verified", proof: exact });
        return;
      }

      setStatus("Looking for similar sealed photos…");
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
      setStatus(null);
    }
  }

  function reset() {
    setPreview(null);
    setFp(null);
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-5 pt-6">
      <div>
        <h1 className="text-2xl font-bold">Verify an image</h1>
        <p className="text-sm text-zinc-400">
          Checked on your device against Solana. No wallet needed, and the image is never uploaded.
        </p>
      </div>

      {!preview && <ImagePicker onPick={onPick} cameraLabel="Photograph something" fileLabel="Choose an image" />}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Image being verified" className="max-h-[45vh] w-full rounded-2xl bg-zinc-900 object-contain" />
      )}

      {status && <Spinner label={status} />}
      {error && <ErrorBox message={error} />}

      {result?.kind === "verified" && (
        <VerdictBanner kind="verified">
          <ProofDetails proof={result.proof} />
        </VerdictBanner>
      )}

      {result?.kind === "modified" && (
        <VerdictBanner kind="modified">
          <p className="mb-3 text-sm text-zinc-300">
            {Math.round(((64 - result.match.distance) / 64) * 100)}% visual match ({result.match.distance}/64 bits differ)
            with this sealed original:
          </p>
          {result.match.thumbnail_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={result.match.thumbnail_url}
              alt="Sealed original"
              className="mb-3 max-h-64 w-full rounded-xl bg-zinc-900 object-contain"
            />
          )}
          <ProofDetails proof={result.proof} />
        </VerdictBanner>
      )}

      {result?.kind === "unknown" && (
        <VerdictBanner kind="unknown">
          <p className="text-sm text-zinc-400">
            This does not mean the image is fake, only that nobody sealed it with Ukweli. Ask the source for the
            original or a proof link.
          </p>
        </VerdictBanner>
      )}

      {fp && !status && (
        <Card>
          <dl className="divide-y divide-zinc-800">
            <KV k="SHA-256" v={fp.shaHex} mono />
            <KV k="Perceptual hash" v={fp.phashHex} mono />
          </dl>
        </Card>
      )}

      {preview && !status && (
        <button onClick={reset} className="h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 font-semibold">
          Verify another image
        </button>
      )}
    </div>
  );
}

function ProofDetails({ proof }: { proof: ProofView }) {
  return (
    <div className="rounded-xl bg-zinc-950/60 p-3">
      <dl className="divide-y divide-zinc-800">
        <KV
          k="Sealed by"
          v={
            <a className="underline" href={explorerAddress(proof.owner)} target="_blank" rel="noreferrer">
              {shortAddr(proof.owner, 6)}
            </a>
          }
          mono
        />
        <KV k="Sealed at" v={formatTime(proof.timestamp)} />
        {proof.caption && <KV k="Caption" v={proof.caption} />}
        <KV k="Slot" v={proof.slot.toLocaleString()} />
      </dl>
      <Link href={`/proof/${proof.sha256}`} className="mt-2 inline-block text-sm underline">
        Full proof →
      </Link>
    </div>
  );
}
