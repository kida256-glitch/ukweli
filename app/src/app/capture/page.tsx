"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { QRCodeSVG } from "qrcode.react";
import { Card, ErrorBox, ImagePicker, KV, Spinner, WalletButton, formatTime, shortAddr } from "@/components/ui";
import { VerdictBanner } from "@/components/Verdict";
import { fingerprint, type Fingerprint } from "@/lib/fingerprint";
import { makeThumbnail } from "@/lib/hash";
import { fetchProofBySha, registerProof, type ProofView } from "@/lib/program";
import { MAX_CAPTION_BYTES, PROGRAM_NOT_CONFIGURED, SITE_URL, explorerTx } from "@/lib/config";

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
      const result = await fingerprint(f);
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
      setStage("pick");
    }
  }

  async function seal() {
    if (!wallet || !fp || !file) return;
    setError(null);
    setStage("sealing");
    try {
      const { signature: sig } = await registerProof(connection, wallet, fp.shaBytes, fp.phashHex, caption.trim());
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

  function reset() {
    setFile(null);
    setPreview(null);
    setFp(null);
    setCaption("");
    setStage("pick");
    setError(null);
    setIndexWarning(null);
    setSignature(null);
    setProof(null);
  }

  const shareUrl =
    fp && typeof window !== "undefined" ? `${SITE_URL || window.location.origin}/proof/${fp.shaHex}` : "";

  return (
    <div className="flex flex-col gap-5 pt-6">
      <div>
        <h1 className="text-2xl font-bold">Capture &amp; seal</h1>
        <p className="text-sm text-zinc-400">
          Your photo is fingerprinted on this device. Only the fingerprint goes on Solana.
        </p>
      </div>

      {PROGRAM_NOT_CONFIGURED && (
        <ErrorBox message="NEXT_PUBLIC_PROGRAM_ID is not set yet. Deploy the program and add its ID to .env.local." />
      )}

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm text-zinc-400">
            {wallet ? (
              <>
                Wallet <span className="font-mono text-zinc-200">{shortAddr(wallet.publicKey.toBase58())}</span>
                {balance !== null && <> · {balance.toFixed(3)} SOL</>}
              </>
            ) : (
              "Connect a wallet to seal photos"
            )}
          </div>
          <WalletButton />
        </div>
        {wallet && balance !== null && balance < MIN_SOL && (
          <p className="text-sm text-modified">
            You need a little devnet SOL (about 0.002) to seal.{" "}
            <a className="underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">
              Get some from the faucet
            </a>
            .
          </p>
        )}
      </Card>

      {stage === "pick" && <ImagePicker onPick={onPick} />}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Selected photo" className="max-h-[50vh] w-full rounded-2xl object-contain bg-zinc-900" />
      )}

      {stage === "hashing" && <Spinner label="Fingerprinting on your device…" />}

      {fp && stage !== "pick" && stage !== "hashing" && (
        <Card>
          <dl className="divide-y divide-zinc-800">
            <KV k="SHA-256" v={fp.shaHex} mono />
            <KV k="Perceptual hash" v={fp.phashHex} mono />
          </dl>
        </Card>
      )}

      {stage === "exists" && proof && (
        <VerdictBanner kind="verified">
          <p className="text-sm text-zinc-300">
            This exact photo was already sealed by{" "}
            <span className="font-mono">{shortAddr(proof.owner)}</span> on {formatTime(proof.timestamp)}.
          </p>
          <div className="mt-3 flex gap-3">
            <Link href={`/proof/${proof.sha256}`} className="underline">
              View proof
            </Link>
            <button onClick={reset} className="underline">
              Seal another
            </button>
          </div>
        </VerdictBanner>
      )}

      {(stage === "ready" || stage === "sealing") && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-zinc-400">Caption (optional)</span>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g. Nairobi CBD, flooding on Moi Ave"
              className="h-12 rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-base outline-none focus:border-verified"
              disabled={stage === "sealing"}
            />
            <span className={`text-xs ${captionBytes > MAX_CAPTION_BYTES ? "text-red-400" : "text-zinc-500"}`}>
              {captionBytes}/{MAX_CAPTION_BYTES} bytes
            </span>
          </label>
          <button
            onClick={seal}
            disabled={!wallet || stage === "sealing" || captionBytes > MAX_CAPTION_BYTES || PROGRAM_NOT_CONFIGURED}
            className="h-14 w-full rounded-xl bg-verified text-base font-semibold text-zinc-950 disabled:opacity-50"
          >
            {stage === "sealing" ? "Waiting for signature…" : wallet ? "Seal on Solana" : "Connect wallet to seal"}
          </button>
          <button onClick={reset} disabled={stage === "sealing"} className="h-12 w-full rounded-xl text-zinc-400">
            Choose a different photo
          </button>
        </div>
      )}

      {stage === "indexing" && <Spinner label="Sealed! Adding to the similarity index…" />}

      {stage === "done" && proof && fp && (
        <VerdictBanner kind="verified">
          <p className="text-sm text-zinc-300">Sealed on Solana devnet at {formatTime(proof.timestamp)}.</p>
          <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-white p-4">
            <QRCodeSVG value={shareUrl} size={180} />
            <span className="text-center text-xs text-zinc-700">Scan to check this photo&apos;s proof</span>
          </div>
          <div className="mt-4 grid gap-2">
            <Link
              href={`/proof/${fp.shaHex}`}
              className="grid h-12 place-items-center rounded-xl bg-verified font-semibold text-zinc-950"
            >
              View proof page
            </Link>
            {signature && (
              <a
                href={explorerTx(signature)}
                target="_blank"
                rel="noreferrer"
                className="grid h-12 place-items-center rounded-xl border border-zinc-700 font-semibold"
              >
                View transaction on Explorer
              </a>
            )}
            <button onClick={reset} className="h-12 rounded-xl text-zinc-400">
              Seal another photo
            </button>
          </div>
          {indexWarning && <p className="mt-3 text-xs text-modified">{indexWarning}</p>}
        </VerdictBanner>
      )}

      {error && <ErrorBox message={error} />}
    </div>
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
  if (/insufficient|0x1\b|debit an account/i.test(msg)) return "Not enough devnet SOL. Use the faucet and try again.";
  return `Sealing failed: ${msg}`;
}
