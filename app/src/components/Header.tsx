"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Camera, ScanSearch } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/capture", label: "Seal", icon: Camera },
  { href: "/verify", label: "Verify", icon: ScanSearch },
];

export default function Header() {
  const pathname = usePathname();
  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3">
      <nav className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-2 rounded-full border border-white/10 bg-zinc-950/60 p-1.5 pl-3 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2 rounded-full pr-2 font-semibold tracking-tight">
          <Logo className="h-7 w-7" />
          <span>Ukweli</span>
        </Link>
        <div className="flex items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "relative flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
                  active ? "text-emerald-950" : "text-zinc-300 hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-emerald-400 to-green-600 shadow-[0_6px_20px_-6px_rgba(34,197,94,0.8)]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className="relative h-4 w-4" />
                <span className="relative">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
