"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useConnection } from "@solana/wallet-adapter-react";
import { QRCodeSVG } from "qrcode.react";
import { Card, ErrorBox, KV, Spinner, formatTime, shortAddr } from "@/components/ui";
import { VerdictBanner } from "@/components/Verdict";
import { hexToBytes, isSha256Hex } from "@/lib/hash";
import { fetchProofBySha, type ProofView } from "@/lib/program";
import { SITE_URL, explorerAddress, explorerTx } from "@/lib/config";
import { supabaseAnon, type ProofRow } from "@/lib/supabase";

export default function ProofPage() {
  const params = useParams<{ sha: string }>();
  const sha = (params.sha || "").toLowerCase();
  const { connection } = useConnection();

  const [loading, setLoading] = useState(true);
  const [proof, setProof] = useState<ProofView | null>(null);
  const [row, setRow] = useState<ProofRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSha256Hex(sha)) {
      setError("This is not a valid proof link.");
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const p = await fetchProofBySha(connection, hexToBytes(sha));
        if (cancelled) return;
        setProof(p);
        const db = supabaseAnon();
        if (db && p) {
          const { data } = await db.from("proofs").select("*").eq("sha256", sha).maybeSingle();
          if (!cancelled) setRow((data as ProofRow) ?? null);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("Could not reach Solana. Try again in a moment.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sha, connection]);

  const url = typeof window !== "undefined" ? `${SITE_URL || window.location.origin}/proof/${sha}` : "";

  return (
    <div className="flex flex-col gap-5 pt-6">
      <h1 className="text-2xl font-bold">Proof of origin</h1>

      {loading && <Spinner label="Reading proof from Solana…" />}
      {error && <ErrorBox message={error} />}

      {!loading && !error && !proof && (
        <VerdictBanner kind="unknown">
          <p className="font-mono text-xs break-all text-zinc-400">{sha}</p>
        </VerdictBanner>
      )}

      {proof && (
        <>
          <VerdictBanner kind="verified">
            <p className="text-sm text-zinc-300">
              Read directly from Solana devnet. To check a file against this proof, open{" "}
              <Link href="/verify" className="underline">
                Verify
              </Link>{" "}
              and choose it.
            </p>
          </VerdictBanner>

          {row?.thumbnail_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.thumbnail_url} alt="Sealed photo thumbnail" className="w-full rounded-2xl bg-zinc-900 object-contain" />
          )}

          <Card>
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
              <KV k="SHA-256" v={proof.sha256} mono />
              <KV k="Perceptual hash" v={proof.phash} mono />
              <KV
                k="Proof account"
                v={
                  <a className="underline" href={explorerAddress(proof.pda)} target="_blank" rel="noreferrer">
                    {shortAddr(proof.pda, 6)}
                  </a>
                }
                mono
              />
              {row?.tx_signature && (
                <KV
                  k="Transaction"
                  v={
                    <a className="underline" href={explorerTx(row.tx_signature)} target="_blank" rel="noreferrer">
                      {shortAddr(row.tx_signature, 6)}
                    </a>
                  }
                  mono
                />
              )}
            </dl>
          </Card>

          {url && (
            <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-5">
              <QRCodeSVG value={url} size={200} />
              <span className="text-xs text-zinc-700">Share this proof</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
