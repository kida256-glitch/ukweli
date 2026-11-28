"use client";

/**
 * Visual effect primitives (patterns popularised on 21st.dev: Background Paths,
 * Spotlight Card, Shimmer Button, Text Rotate, Marquee), written for Ukweli.
 */

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

// ---------- Background paths ----------

export function BackgroundPaths({ className }: { className?: string }) {
  const paths = Array.from({ length: 22 }, (_, i) => {
    const o = i * 9;
    return {
      d: `M-${380 - o} -${189 + i * 6}C-${380 - o} -${189 + i * 6} -${312 - o} ${216 - i * 6} ${152 - o} ${343 - i * 6}C${616 - o} ${470 - i * 6} ${684 - o} ${875 - i * 6} ${684 - o} ${875 - i * 6}`,
      w: 0.4 + i * 0.03,
      op: 0.05 + i * 0.012,
      dur: 18 + ((i * 7) % 14),
    };
  });
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <svg className="h-full w-full text-verified" viewBox="0 0 696 316" fill="none" preserveAspectRatio="xMidYMid slice">
        {paths.map((p, i) => (
          <path
            key={i}
            d={p.d}
            stroke="currentColor"
            strokeWidth={p.w}
            strokeOpacity={p.op}
            strokeDasharray="60 340"
            style={{ animation: `path-flow ${p.dur}s linear infinite`, animationDelay: `-${i * 1.3}s` }}
          />
        ))}
        <style>{`@keyframes path-flow { from { stroke-dashoffset: 400; } to { stroke-dashoffset: 0; } }`}</style>
      </svg>
    </div>
  );
}

// ---------- Spotlight card ----------

export function SpotlightCard({
  children,
  className,
  color = "34 197 94",
}: {
  children: ReactNode;
  className?: string;
  color?: string; // "r g b"
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        ref.current!.style.setProperty("--x", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-sm transition-colors hover:border-white/20",
        className,
      )}
      style={{ ["--spot" as string]: color }}
    >
      <div
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: "radial-gradient(420px circle at var(--x, 50%) var(--y, 50%), rgb(var(--spot) / 0.16), transparent 45%)",
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}

// ---------- Shimmer button ----------

type ShimmerProps = {
  children: ReactNode;
  className?: string;
  variant?: "primary" | "ghost";
  size?: "md" | "lg";
};

const shimmerBase =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
const shimmerVariants = {
  primary:
    "bg-gradient-to-b from-emerald-400 to-green-600 text-emerald-950 shadow-[0_0_0_1px_rgba(255,255,255,0.18)_inset,0_10px_30px_-10px_rgba(34,197,94,0.8)] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.25)_inset,0_14px_40px_-10px_rgba(34,197,94,0.95)]",
  ghost: "border border-white/15 bg-white/[0.04] text-zinc-100 backdrop-blur hover:bg-white/[0.08]",
};
const shimmerSizes = { md: "h-11 px-5 text-sm", lg: "h-14 px-7 text-base" };

function Sheen({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full"
    />
  );
}

export function ShimmerLink({
  href,
  children,
  className,
  variant = "primary",
  size = "lg",
}: ShimmerProps & { href: string }) {
  return (
    <Link href={href} className={cn(shimmerBase, shimmerVariants[variant], shimmerSizes[size], className)}>
      <Sheen show={variant === "primary"} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </Link>
  );
}

export function ShimmerButton({
  children,
  className,
  variant = "primary",
  size = "lg",
  ...rest
}: ShimmerProps & Omit<ComponentProps<"button">, "children" | "className">) {
  return (
    <button className={cn(shimmerBase, shimmerVariants[variant], shimmerSizes[size], className)} {...rest}>
      <Sheen show={variant === "primary"} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

// ---------- Text rotate ----------

export function TextRotate({ words, className, interval = 2200 }: { words: string[]; className?: string; interval?: number }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval, reduce]);
  return (
    <span className={cn("relative inline-flex overflow-hidden align-bottom", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[i]}
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="inline-block"
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// ---------- Marquee ----------

export function Marquee({ children, className, duration = 40 }: { children: ReactNode; className?: string; duration?: number }) {
  return (
    <div
      className={cn(
        "group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
        className,
      )}
      style={{ ["--marquee-duration" as string]: `${duration}s` }}
    >
      <div className="flex w-max shrink-0 animate-marquee gap-4 pr-4 group-hover:[animation-play-state:paused]">
        {children}
        {children}
      </div>
    </div>
  );
}

// ---------- Reveal on scroll ----------

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

// ---------- Success burst ----------

export function Burst({ count = 22 }: { count?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const colors = ["#22c55e", "#86efac", "#fde68a", "#34d399", "#ffffff"];
  return (
    <div className="pointer-events-none absolute left-1/2 top-6 z-10 h-0 w-0" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const dist = 90 + (i % 4) * 28;
        return (
          <motion.span
            key={i}
            className="absolute h-2 w-2 rounded-full"
            style={{ background: colors[i % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0, scale: 0.4 }}
            transition={{ duration: 1.1, ease: [0.2, 0.8, 0.3, 1], delay: (i % 3) * 0.04 }}
          />
        );
      })}
    </div>
  );
}

// ---------- Section heading ----------

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium tracking-wide text-zinc-300",
        className,
      )}
    >
      {children}
    </span>
  );
}
