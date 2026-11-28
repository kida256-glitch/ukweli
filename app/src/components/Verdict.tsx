import type { ReactNode } from "react";

export type VerdictKind = "verified" | "modified" | "unknown";

const STYLES: Record<VerdictKind, { ring: string; bg: string; text: string; icon: string; title: string; sub: string }> = {
  verified: {
    ring: "border-verified",
    bg: "bg-verified/10",
    text: "text-verified",
    icon: "✓",
    title: "Verified original",
    sub: "This exact file was sealed on Solana. Not one byte has changed.",
  },
  modified: {
    ring: "border-modified",
    bg: "bg-modified/10",
    text: "text-modified",
    icon: "≈",
    title: "Modified copy of a verified original",
    sub: "Looks like a sealed photo, but the file is different: recompressed, cropped, filtered or edited.",
  },
  unknown: {
    ring: "border-unknown",
    bg: "bg-unknown/10",
    text: "text-zinc-300",
    icon: "?",
    title: "No proof of origin",
    sub: "Nothing on-chain matches this image. Treat with caution.",
  },
};

export function VerdictBanner({ kind, children }: { kind: VerdictKind; children?: ReactNode }) {
  const s = STYLES[kind];
  return (
    <section className={`rounded-2xl border-2 ${s.ring} ${s.bg} p-5`} aria-live="polite">
      <div className="flex items-start gap-4">
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 ${s.ring} text-2xl font-bold ${s.text}`}
          aria-hidden
        >
          {s.icon}
        </div>
        <div>
          <h2 className={`text-xl font-bold ${s.text}`}>{s.title}</h2>
          <p className="mt-1 text-sm text-zinc-300">{s.sub}</p>
        </div>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export function VerdictLegend() {
  return (
    <div className="grid gap-3">
      {(Object.keys(STYLES) as VerdictKind[]).map((k) => {
        const s = STYLES[k];
        return (
          <div key={k} className={`flex items-start gap-3 rounded-xl border ${s.ring} ${s.bg} p-4`}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${s.ring} font-bold ${s.text}`}>
              {s.icon}
            </span>
            <div>
              <div className={`font-semibold ${s.text}`}>{k === "unknown" ? "No proof of origin" : s.title}</div>
              <div className="text-sm text-zinc-400">{s.sub}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
