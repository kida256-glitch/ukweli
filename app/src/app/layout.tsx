import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";
import WalletProviders from "@/components/WalletProviders";
import Header from "@/components/Header";
import { Logo } from "@/components/Logo";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ukweli: prove what's real",
  description:
    "Seal photos on Solana at capture time. Anyone can later check if an image is the verified original, a modified copy, or has no proof of origin.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} bg-zinc-950 text-zinc-100 antialiased`}>
        {/* Ambient background */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,black,transparent)]" />
          <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px]" />
          <div className="absolute bottom-[-20%] right-[-10%] h-[420px] w-[420px] rounded-full bg-amber-500/[0.06] blur-[120px]" />
        </div>

        <WalletProviders>
          <Header />
          <main className="pt-20">{children}</main>
          <footer className="mx-auto mt-24 flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/5 px-5 py-8 text-sm text-zinc-500 sm:flex-row">
            <div className="flex items-center gap-2">
              <Logo className="h-6 w-6" />
              <span>
                <span className="text-zinc-300">Ukweli</span> means &ldquo;truth&rdquo; in Swahili.
              </span>
            </div>
            <div className="flex items-center gap-5">
              <Link href="/capture" className="hover:text-zinc-200">
                Seal
              </Link>
              <Link href="/verify" className="hover:text-zinc-200">
                Verify
              </Link>
              <a href="https://github.com/kida256-glitch/ukweli" target="_blank" rel="noreferrer" className="hover:text-zinc-200">
                GitHub
              </a>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-verified" /> Solana devnet
              </span>
            </div>
          </footer>
        </WalletProviders>
      </body>
    </html>
  );
}
