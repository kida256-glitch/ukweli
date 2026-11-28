"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useConnection } from "@solana/wallet-adapter-react";
import { BadgeCheck, GitBranch, ScanSearch, Share2 } from "lucide-react";
import { ErrorBox, HashChip, PageShell, Spinner } from "@/components/ui";
import { ShimmerButton, ShimmerLink } from "@/components/fx";
import { VerdictBanner } from "@/components/Verdict";
import { Certificate } from "@/components/Certificate";
import { hexToBytes, isSha256Hex } from "@/lib/hash";
import { fetchEditsOf, fetchLineage, fetchProofBySha, type ProofView } from "@/lib/program";
import { Lineage } from "@/components/Lineage";
import { PublicKey } from "@solana/web3.js";
import { SITE_URL } from "@/lib/config";
import { supabaseAnon, type ProofRow } from "@/lib/supabase";

export default function ProofPage() {
  const params = useParams<{ sha: string }>();
  const sha = (params.sha || "").toLowerCase();
  const { connection } = useConnection();

  const [loading, setLoading] = useState(true);
  const [proof, setProof] = useState<ProofView | null>(null);
  const [row, setRow] = useState<ProofRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [chain, setChain] = useState<ProofView[]>([]);
  const [edits, setEdits] = useState<ProofView[]>([]);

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
        if (p) {
          // Provenance, read from chain (best effort: the proof itself is already verified).
          fetchLineage(connection, p)
            .then((c) => !cancelled && setChain(c))
            .catch(() => {});
          fetchEditsOf(connection, new PublicKey(p.pda))
            .then((e) => !cancelled && setEdits(e))
            .catch(() => {});
        }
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

  const isEdit = chain.length > 1;
  const url = typeof window !== "undefined" ? `${SITE_URL || window.location.origin}/proof/${sha}` : "";

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "Ukweli proof of origin", url }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <PageShell>
      {loading && (
        <div className="grid min-h-[40vh] place-items-center">
          <Spinner label="Reading proof from Solana…" />
        </div>
      )}
      {error && <ErrorBox message={error} />}

      {!loading && !error && !proof && (
        <>
          <VerdictBanner kind="unknown">
            <p className="text-sm text-zinc-400">No proof exists on-chain for this fingerprint.</p>
          </VerdictBanner>
          <HashChip label="SHA-256" value={sha} />
        </>
      )}

      {proof && (
        <>
          <div className="flex items-center gap-3">
            {isEdit ? <GitBranch className="h-7 w-7 text-teal-300" /> : <BadgeCheck className="h-7 w-7 text-verified" />}
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{isEdit ? "Verified edit" : "Verified original"}</h1>
              <p className="text-sm text-zinc-400">Read live from Solana devnet: not from our servers.</p>
            </div>
          </div>

          <Certificate
            proof={proof}
            imageUrl={row?.thumbnail_url}
            txSignature={row?.tx_signature}
            shareUrl={url}
            editOf={isEdit ? { sha256: chain[1].sha256, caption: chain[1].caption } : undefined}
          />

          {isEdit && <Lineage chain={chain} currentSha={proof.sha256} />}

          {edits.length > 0 && (
            <Lineage
              chain={[...edits].reverse().concat(proof)}
              currentSha={proof.sha256}
              title={`Verified edits of this photo (${edits.length})`}
            />
          )}

          <div className="grid gap-3">
            <HashChip label="SHA-256 · exact fingerprint" value={proof.sha256} />
            <HashChip label="dHash · perceptual fingerprint" value={proof.phash} />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <ShimmerLink href="/verify" size="md">
              <ScanSearch className="h-4 w-4" /> Check a file against it
            </ShimmerLink>
            <ShimmerButton variant="ghost" size="md" onClick={share}>
              <Share2 className="h-4 w-4" /> {copied ? "Link copied" : "Share proof"}
            </ShimmerButton>
          </div>
        </>
      )}
    </PageShell>
  );
}

