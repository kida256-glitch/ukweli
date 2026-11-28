import { cn } from "@/lib/cn";

/** Ukweli mark: a "U" that doubles as a seal / shield. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid place-items-center rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 shadow-[0_0_0_1px_rgba(255,255,255,0.2)_inset,0_6px_18px_-6px_rgba(34,197,94,0.9)]",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none">
        <path d="M6 4v8a6 6 0 0 0 12 0V4" stroke="#052e16" strokeWidth="3" strokeLinecap="round" />
        <path d="M9.5 12.2l1.8 1.8 3.4-3.6" stroke="#052e16" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
