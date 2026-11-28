"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { motion } from "motion/react";
import { Camera, Droplets, GitBranch, PenLine, RotateCcw, Share2, Wallet } from "lucide-react";
import {
  Card,
  DropZone,
  ErrorBox,
  HashChip,
  PageShell,
  PageTitle,
  ScanPreview,
  StepList,
  Stepper,
  WalletButton,
  formatTime,
  shortAddr,
} from "@/components/ui";
import { ShimmerButton, ShimmerLink, Burst } from "@/components/fx";
import { VerdictBanner } from "@/components/Verdict";
import { Certificate } from "@/components/Certificate";
import { EditOfPicker, type ParentChoice } from "@/components/EditOfPicker";
import { fingerprint, type Fingerprint } from "@/lib/fingerprint";
import { hexToBytes, makeThumbnail } from "@/lib/hash";
import { fetchProofBySha, registerEdit, registerProof, type ProofView } from "@/lib/program";
import { MAX_CAPTION_BYTES, PROGRAM_NOT_CONFIGURED, SITE_URL } from "@/lib/config";

type Stage = "pick" | "hashing" | "ready" | "sealing" | "indexing" | "done" | "exists";

const MIN_SOL = 0.003;

export default function CapturePage() {
  const wallet = useAnchorWallet();
  const { connection } = useConnection();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fp, setFp] = useState<Fingerprint | null>(null);
  const [caption, setCaption] = useState("");
  const [stage, setStage] = useState<Stage>("pick");
  const [error, setError] = useState<string | null>(null);
  const [indexWarning, setIndexWarning] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [proof, setProof] = useState<ProofView | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [parent, setParent] = useState<ParentChoice | null>(null);
  const [sealedParent, setSealedParent] = useState<ParentChoice | null>(null);

  const captionBytes = new TextEncoder().encode(caption).length;

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  useEffect(() => {
    if (!wallet) return setBalance(null);
    let cancelled = false;
    connection
      .getBalance(wallet.publicKey)
      .then((l) => !cancelled && setBalance(l / LAMPORTS_PER_SOL))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [wallet, connection, stage]);

  async function onPick(f: File) {
    setError(null);
    setIndexWarning(null);
    setSignature(null);
    setProof(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStage("hashing");
    try {
      const [result] = await Promise.all([fingerprint(f), new Promise((r) => setTimeout(r, 900))]);
      setFp(result);
      const existing = await fetchProofBySha(connection, result.shaBytes).catch(() => null);
      if (existing) {
        setProof(existing);
        setStage("exists");
      } else {
        setStage("ready");
      }
    } catch (e) {
      console.error(e);
      setError("Could not read this image. Try a JPEG or PNG photo.");
      reset(false);
    }
  }

  async function seal() {
    if (!wallet || !fp || !file) return;
    setError(null);
    setStage("sealing");
    try {
      const { signature: sig } = parent
        ? await registerEdit(connection, wallet, fp.shaBytes, fp.phashHex, caption.trim(), hexToBytes(parent.sha256))
        : await registerProof(connection, wallet, fp.shaBytes, fp.phashHex, caption.trim());
      setSealedParent(parent);
      setSignature(sig);
      const onChain = await fetchProofBySha(connection, fp.shaBytes);
      setProof(onChain);

      setStage("indexing");
      const thumbnail = await makeThumbnail(file).catch(() => undefined);
      const warning = await indexProof(fp.shaHex, sig, thumbnail);
      setIndexWarning(warning);
      setStage("done");
    } catch (e) {
      console.error(e);
      setError(friendlyError(e));
      setStage("ready");
    }
  }

  function reset(clearError = true) {
    setFile(null);
    setPreview(null);
    setFp(null);
    setCaption("");
    setStage("pick");
    if (clearError) setError(null);
    setIndexWarning(null);
    setSignature(null);
    setProof(null);
    setParent(null);
    setSealedParent(null);
  }

  const shareUrl = fp && typeof window !== "undefined" ? `${SITE_URL || window.location.origin}/proof/${fp.shaHex}` : "";
  const stepIndex = !wallet ? 0 : stage === "pick" || stage === "hashing" ? 1 : stage === "done" ? 3 : 2;

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "Ukweli proof of origin", url: shareUrl }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(shareUrl);
    }
  }

  return (
    <PageShell>
      <PageTitle
        icon={<Camera className="h-6 w-6" />}
        title="Seal a photo"
        subtitle="Fingerprinted on this device. Only the fingerprint goes on Solana."
      />

      <Stepper current={stepIndex} steps={["Connect", "Choose", "Seal"]} />

      {PROGRAM_NOT_CONFIGURED && (
        <ErrorBox message="NEXT_PUBLIC_PROGRAM_ID is not set yet. Deploy the program and add its ID to .env.local." />
      )}

      {/* Wallet card */}
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-zinc-300">
              <Wallet className="h-5 w-5" />
            </span>
            <div className="min-w-0 text-sm">
              {wallet ? (
                <>
                  <div className="truncate font-mono text-zinc-100">{shortAddr(wallet.publicKey.toBase58(), 5)}</div>
                  <div className="text-xs text-zinc-500">
                    {balance !== null ? `${balance.toFixed(3)} SOL · devnet` : "Loading balance…"}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-zinc-100">No wallet connected</div>
                  <div className="hidden text-xs text-zinc-500 sm:block">Phantom, Solflare or Mobile Wallet Adapter</div>
                </>
              )}
            </div>
          </div>
          <WalletButton />
        </div>
        {wallet && balance !== null && balance < MIN_SOL && (
          <a
            href="https://faucet.solana.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-2xl border border-modified/30 bg-modified/10 px-3 py-2 text-sm text-amber-200"
          >
            <Droplets className="h-4 w-4" /> You need ~0.002 devnet SOL to seal. Get some from the faucet →
          </a>
        )}
      </Card>

      {stage === "pick" && <DropZone onPick={onPick} />}

      {preview && stage !== "done" && (
        <ScanPreview src={preview} scanning={stage === "hashing" || stage === "sealing" || stage === "indexing"} alt="Selected photo" />
      )}

      {(stage === "hashing" || stage === "sealing" || stage === "indexing") && (
        <StepList
          steps={[
            { label: "Fingerprinting on your device", state: stage === "hashing" ? "active" : "done" },
            {
              label: "Waiting for your wallet signature",
              state: stage === "sealing" ? "active" : stage === "indexing" ? "done" : "todo",
            },
            { label: "Adding to the similarity index", state: stage === "indexing" ? "active" : "todo" },
          ]}
        />
      )}

      {fp && (stage === "ready" || stage === "sealing" || stage === "exists") && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-3">
          <HashChip label="SHA-256 · exact fingerprint" value={fp.shaHex} />
          <HashChip label="dHash · perceptual fingerprint" value={fp.phashHex} />
        </motion.div>
      )}

      {stage === "exists" && proof && (
        <VerdictBanner kind="verified">
          <p className="text-sm text-zinc-300">
            This exact photo was already sealed by <span className="font-mono">{shortAddr(proof.owner)}</span> on{" "}
            {formatTime(proof.timestamp)}.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <ShimmerLink href={`/proof/${proof.sha256}`} size="md">
              View proof
            </ShimmerLink>
            <ShimmerButton variant="ghost" size="md" onClick={() => reset()}>
              <RotateCcw className="h-4 w-4" /> Seal another
            </ShimmerButton>
          </div>
        </VerdictBanner>
      )}

      {(stage === "ready" || stage === "sealing") && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
          {wallet && fp && (
            <EditOfPicker
              owner={wallet.publicKey.toBase58()}
              phashHex={fp.phashHex}
              shaHex={fp.shaHex}
              value={parent}
              onChange={setParent}
              disabled={stage === "sealing"}
            />
          )}
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-zinc-400">Caption (optional, stored on-chain)</span>
            <div className="relative">
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Nairobi CBD, flooding on Moi Ave"
                className="h-14 w-full rounded-2xl border border-white/10 bg-zinc-900/70 px-4 pr-20 text-base outline-none transition placeholder:text-zinc-600 focus:border-verified/60 focus:ring-4 focus:ring-verified/10"
                disabled={stage === "sealing"}
              />
              <span
                className={`absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs ${
                  captionBytes > MAX_CAPTION_BYTES ? "text-red-400" : "text-zinc-500"
                }`}
              >
                {captionBytes}/{MAX_CAPTION_BYTES}
              </span>
            </div>
          </label>
          <ShimmerButton
            onClick={seal}
            disabled={!wallet || stage === "sealing" || captionBytes > MAX_CAPTION_BYTES || PROGRAM_NOT_CONFIGURED}
            className="w-full"
          >
            {parent ? <GitBranch className="h-5 w-5" /> : <PenLine className="h-5 w-5" />}
            {stage === "sealing"
              ? "Waiting for signature…"
              : !wallet
                ? "Connect a wallet to seal"
                : parent
                  ? "Seal as verified edit"
                  : "Seal on Solana"}
          </ShimmerButton>
          <p className="text-center text-xs text-zinc-500">
            Sealing also shares a 400px preview with the public similar-image index. The full-size photo stays on your
            device.
          </p>
          <button
            onClick={() => reset()}
            disabled={stage === "sealing"}
            className="h-11 w-full rounded-full text-sm text-zinc-400 transition hover:text-zinc-200"
          >
            Choose a different photo
          </button>
        </motion.div>
      )}

      {stage === "done" && proof && fp && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative flex flex-col gap-4">
          <Burst />
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              {sealedParent ? (
                <>
                  Edit sealed. <span className="text-teal-300">Linked to your original.</span>
                </>
              ) : (
                <>
                  Sealed. <span className="text-verified">It&apos;s on-chain.</span>
                </>
              )}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {sealedParent
                ? `This version now verifies as a verified edit of “${sealedParent.caption || "your original"}”.`
                : "Anyone can now check this photo against the proof below."}
            </p>
          </div>
          <Certificate
            proof={proof}
            imageUrl={preview}
            txSignature={signature}
            shareUrl={shareUrl}
            editOf={sealedParent ?? undefined}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <ShimmerLink href={`/proof/${fp.shaHex}`} size="md">
              Open proof page
            </ShimmerLink>
            <ShimmerButton variant="ghost" size="md" onClick={share}>
              <Share2 className="h-4 w-4" /> Share link
            </ShimmerButton>
          </div>
          <button onClick={() => reset()} className="h-11 text-sm text-zinc-400 hover:text-zinc-200">
            Seal another photo
          </button>
          {indexWarning && <p className="text-xs text-modified">{indexWarning}</p>}
        </motion.div>
      )}

      {error && <ErrorBox message={error} />}

      {stage === "pick" && (
        <p className="text-center text-xs text-zinc-500">
          Want to check an image instead?{" "}
          <Link href="/verify" className="text-zinc-300 underline-offset-4 hover:underline">
            Verify it
          </Link>
        </p>
      )}
    </PageShell>
  );
}

async function indexProof(sha256: string, txSignature: string, thumbnail?: string): Promise<string | null> {
  let last = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("/api/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sha256, txSignature, thumbnail }),
      });
      if (res.ok) return null;
      const body = await res.json().catch(() => ({}));
      last = body.error || res.statusText;
      if (res.status === 400 || res.status === 503) break;
    } catch (e) {
      last = String(e);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return `Your proof is safely on-chain, but the similarity index could not be updated (${last}). Exact-match verification still works.`;
}

function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/User rejected|rejected the request|declined/i.test(msg)) return "You cancelled the signature.";
  if (/already in use/i.test(msg)) return "This exact photo has already been sealed.";
  if (/CaptionTooLong/i.test(msg)) return "Caption is too long (max 64 bytes).";
  if (/NotParentOwner/i.test(msg)) return "Only the wallet that sealed the original can seal an edit of it.";
  if (/EditOfItself/i.test(msg)) return "An edit has to be a different file from the original.";
  if (/insufficient|0x1\b|debit an account/i.test(msg)) return "Not enough devnet SOL. Use the faucet and try again.";
  return `Sealing failed: ${msg}`;
}
