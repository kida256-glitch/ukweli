"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { AlertTriangle, Camera, Check, Copy, ImagePlus, Loader2, UploadCloud } from "lucide-react";
import { cn } from "@/lib/cn";

/** Wallet button rendered client-side only (avoids hydration mismatch). */
export const WalletButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false, loading: () => <div className="h-11 w-36 animate-pulse rounded-full bg-zinc-800" /> },
);

export function shortAddr(a: string, n = 4) {
  return a.length > 2 * n + 3 ? `${a.slice(0, n)}…${a.slice(-n)}` : a;
}

export function formatTime(unixSeconds: number) {
  return new Date(unixSeconds * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pt-6", className)}>{children}</div>;
}

export function PageTitle({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-verified shadow-[0_0_30px_-8px_rgba(34,197,94,0.7)]">
        {icon}
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
      </div>
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-3xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-sm", className)}>{children}</div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-zinc-300" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-verified" />
      {label}
    </div>
  );
}

export function KV({ k, v, mono = false }: { k: string; v: ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{k}</dt>
      <dd className={cn("break-all text-sm text-zinc-200 sm:text-right", mono && "font-mono")}>{v}</dd>
    </div>
  );
}

/** Monospace hash with a copy button. */
export function HashChip({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">{label}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            });
          }}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="h-3 w-3 text-verified" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="break-all font-mono text-xs leading-relaxed text-emerald-200/90">{value}</div>
    </div>
  );
}

/** Drag-and-drop zone plus a big "camera" button for phones. */
export function DropZone({
  onPick,
  disabled,
  title = "Drop a photo here",
  cameraLabel = "Take a photo",
}: {
  onPick: (file: File) => void;
  disabled?: boolean;
  title?: string;
  cameraLabel?: string;
}) {
  const cam = useRef<HTMLInputElement>(null);
  const lib = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) onPick(f);
  };

  return (
    <div className="grid gap-3">
      <button
        type="button"
        disabled={disabled}
        onClick={() => lib.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = Array.from(e.dataTransfer.files).find((x) => x.type.startsWith("image/"));
          if (f) onPick(f);
        }}
        className={cn(
          "border-spin group relative flex min-h-56 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl p-8 text-center transition disabled:opacity-50",
          over && "scale-[1.01]",
        )}
      >
        <div className="bg-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
        <motion.span
          animate={over ? { scale: 1.12, rotate: -6 } : { scale: 1, rotate: 0 }}
          className="relative grid h-16 w-16 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-verified shadow-[0_0_40px_-8px_rgba(34,197,94,0.8)]"
        >
          {over ? <UploadCloud className="h-8 w-8" /> : <ImagePlus className="h-8 w-8" />}
        </motion.span>
        <span className="relative">
          <span className="block text-lg font-semibold text-zinc-100">{over ? "Release to drop" : title}</span>
          <span className="mt-1 block text-sm text-zinc-400">
            or <span className="text-verified underline-offset-4 group-hover:underline">browse your files</span> · JPEG, PNG,
            WebP
          </span>
        </span>
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => cam.current?.click()}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] text-base font-semibold text-zinc-100 backdrop-blur transition hover:bg-white/[0.08] active:scale-[0.99] disabled:opacity-50"
      >
        <Camera className="h-5 w-5" /> {cameraLabel}
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={handle} />
      <input ref={lib} type="file" accept="image/*" className="hidden" onChange={handle} />
    </div>
  );
}

/** Image preview with an animated scan line while `scanning`. */
export function ScanPreview({ src, scanning, alt }: { src: string; scanning: boolean; alt: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-h-[52vh] w-full object-contain" />
      {scanning && (
        <>
          <div className="absolute inset-0 bg-emerald-500/[0.06]" aria-hidden />
          <div className="absolute inset-x-0 h-20 -translate-y-1/2 animate-scan" aria-hidden>
            <div className="h-full w-full bg-gradient-to-b from-transparent via-emerald-300/25 to-transparent" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-300 shadow-[0_0_14px_3px_rgba(110,231,183,0.8)]" />
          </div>
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-l-2 border-b-2", "right-3 bottom-3 border-r-2 border-b-2"].map(
            (c) => (
              <span key={c} className={`absolute h-7 w-7 rounded-[6px] border-emerald-300/90 ${c}`} aria-hidden />
            ),
          )}
        </>
      )}
    </div>
  );
}

export type StepState = "todo" | "active" | "done" | "error";

/** Vertical checklist of steps (used while verifying / sealing). */
export function StepList({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="grid gap-2 rounded-3xl border border-white/10 bg-zinc-900/50 p-4">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-3 text-sm">
          <span
            className={cn(
              "grid h-6 w-6 shrink-0 place-items-center rounded-full border",
              s.state === "done" && "border-verified/60 bg-verified/15 text-verified",
              s.state === "active" && "border-emerald-300/50 text-emerald-300",
              s.state === "todo" && "border-zinc-700 text-zinc-600",
              s.state === "error" && "border-red-500/60 bg-red-500/10 text-red-400",
            )}
          >
            {s.state === "done" && <Check className="h-3.5 w-3.5" />}
            {s.state === "active" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {s.state === "error" && <AlertTriangle className="h-3.5 w-3.5" />}
            {s.state === "todo" && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </span>
          <span className={cn(s.state === "todo" ? "text-zinc-500" : "text-zinc-200")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

/** Horizontal stepper for the capture flow. */
export function Stepper({ current, steps }: { current: number; steps: string[] }) {
  return (
    <div className="flex items-center gap-2">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={label} className="flex flex-1 items-center gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors",
                  done && "border-verified bg-verified text-emerald-950",
                  active && "border-verified text-verified shadow-[0_0_16px_-2px_rgba(34,197,94,0.8)]",
                  !done && !active && "border-zinc-700 text-zinc-500",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn("text-xs font-medium sm:text-sm", active || done ? "text-zinc-200" : "text-zinc-500")}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span className="relative h-px flex-1 overflow-hidden bg-zinc-800">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-verified"
                  initial={false}
                  animate={{ width: done ? "100%" : "0%" }}
                  transition={{ duration: 0.5 }}
                />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-900/80 bg-red-950/40 p-4 text-sm text-red-200" role="alert">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      {message}
    </div>
  );
}
