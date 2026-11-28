"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { BadgeCheck, GitBranch, Layers, ShieldQuestion } from "lucide-react";
import { cn } from "@/lib/cn";

export type VerdictKind = "verified" | "edit" | "modified" | "unknown";

const STYLES: Record<
  VerdictKind,
  { rgb: string; text: string; border: string; icon: typeof BadgeCheck; title: string; sub: string }
> = {
  verified: {
    rgb: "34 197 94",
    text: "text-verified",
    border: "border-verified/60",
    icon: BadgeCheck,
    title: "Verified original",
    sub: "This exact file was sealed on Solana. Not one byte has changed.",
  },
  edit: {
    rgb: "45 212 191",
    text: "text-teal-300",
    border: "border-teal-400/60",
    icon: GitBranch,
    title: "Verified edit of a verified original",
    sub: "Edited and re-sealed by the photographer who sealed the original. Both versions are on-chain.",
  },
  modified: {
    rgb: "245 158 11",
    text: "text-modified",
    border: "border-modified/60",
    icon: Layers,
    title: "Modified copy of a verified original",
    sub: "Looks like a sealed photo, but the file is different: recompressed, cropped, filtered or edited.",
  },
  unknown: {
    rgb: "161 161 170",
    text: "text-zinc-200",
    border: "border-zinc-500/50",
    icon: ShieldQuestion,
    title: "No proof of origin",
    sub: "Nothing on-chain matches this image. Treat with caution.",
  },
};

export function VerdictIcon({ kind, className, pulse = false }: { kind: VerdictKind; className?: string; pulse?: boolean }) {
  const s = STYLES[kind];
  const Icon = s.icon;
  return (
    <span className={cn("relative grid shrink-0 place-items-center", className)}>
      {pulse && (
        <span
          className="absolute inset-0 animate-pulse-ring rounded-full"
          style={{ boxShadow: `0 0 0 2px rgb(${s.rgb} / 0.6)` }}
          aria-hidden
        />
      )}
      <span
        className="grid h-full w-full place-items-center rounded-full border"
        style={{
          borderColor: `rgb(${s.rgb} / 0.5)`,
          background: `radial-gradient(circle at 50% 30%, rgb(${s.rgb} / 0.28), rgb(${s.rgb} / 0.06))`,
          boxShadow: `0 0 30px -6px rgb(${s.rgb} / 0.7)`,
        }}
      >
        <Icon className={cn("h-1/2 w-1/2", s.text)} />
      </span>
    </span>
  );
}

export function VerdictBanner({ kind, children }: { kind: VerdictKind; children?: ReactNode }) {
  const s = STYLES[kind];
  return (
    <motion.section
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={cn("relative overflow-hidden rounded-3xl border bg-zinc-950/70 p-5 backdrop-blur sm:p-6", s.border)}
      style={{ boxShadow: `0 0 60px -20px rgb(${s.rgb} / 0.6)` }}
      aria-live="polite"
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[120%] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: `rgb(${s.rgb} / 0.16)` }}
        aria-hidden
      />
      <div className="relative flex items-start gap-4">
        <VerdictIcon kind={kind} className="h-14 w-14" pulse={kind !== "unknown"} />
        <div className="pt-1">
          <h2 className={cn("text-xl font-semibold tracking-tight sm:text-2xl", s.text)}>{s.title}</h2>
          <p className="mt-1 text-sm text-zinc-400">{s.sub}</p>
        </div>
      </div>
      {children && <div className="relative mt-5">{children}</div>}
    </motion.section>
  );
}
