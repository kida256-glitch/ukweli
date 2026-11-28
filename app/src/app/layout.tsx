import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";
import WalletProviders from "@/components/WalletProviders";
import Header from "@/components/Header";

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
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-zinc-950 text-zinc-100`}>
        <WalletProviders>
          <Header />
          <main className="mx-auto w-full max-w-xl px-4 pb-16">{children}</main>
          <footer className="mx-auto max-w-xl px-4 pb-8 text-center text-xs text-zinc-500">
            Ukweli means &ldquo;truth&rdquo; in Swahili. Running on Solana devnet.
          </footer>
        </WalletProviders>
      </body>
    </html>
  );
}
