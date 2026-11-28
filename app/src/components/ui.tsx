"use client";

import dynamic from "next/dynamic";
import { useRef, type ReactNode } from "react";

/** Wallet button rendered client-side only (avoids hydration mismatch). */
export const WalletButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false, loading: () => <div className="h-11 w-40 animate-pulse rounded-xl bg-zinc-800" /> },
);

export function shortAddr(a: string, n = 4) {
  return a.length > 2 * n + 3 ? `${a.slice(0, n)}…${a.slice(-n)}` : a;
}

export function formatTime(unixSeconds: number) {
  return new Date(unixSeconds * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 ${className}`}>{children}</div>;
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-zinc-300" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-verified" />
      {label}
    </div>
  );
}

export function KV({ k, v, mono = false }: { k: string; v: ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-xs uppercase tracking-wide text-zinc-500">{k}</dt>
      <dd className={`break-all text-sm text-zinc-200 sm:text-right ${mono ? "font-mono" : ""}`}>{v}</dd>
    </div>
  );
}

/** Two big buttons: open the camera, or pick an existing file. */
export function ImagePicker({
  onPick,
  disabled,
  cameraLabel = "Take a photo",
  fileLabel = "Choose from gallery",
}: {
  onPick: (file: File) => void;
  disabled?: boolean;
  cameraLabel?: string;
  fileLabel?: string;
}) {
  const cam = useRef<HTMLInputElement>(null);
  const lib = useRef<HTMLInputElement>(null);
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
        onClick={() => cam.current?.click()}
        className="h-14 w-full rounded-xl bg-verified text-base font-semibold text-zinc-950 transition active:scale-[0.99] disabled:opacity-50"
      >
        📷 {cameraLabel}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => lib.current?.click()}
        className="h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 text-base font-semibold text-zinc-100 transition hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-50"
      >
        🖼️ {fileLabel}
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={handle} />
      <input ref={lib} type="file" accept="image/*" className="hidden" onChange={handle} />
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-200" role="alert">
      {message}
    </div>
  );
}
