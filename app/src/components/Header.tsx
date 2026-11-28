import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-verified text-sm font-bold text-zinc-950">U</span>
          Ukweli
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/capture" className="rounded-lg px-3 py-2 text-zinc-300 hover:bg-zinc-900 hover:text-white">
            Capture
          </Link>
          <Link href="/verify" className="rounded-lg px-3 py-2 text-zinc-300 hover:bg-zinc-900 hover:text-white">
            Verify
          </Link>
        </nav>
      </div>
    </header>
  );
}
