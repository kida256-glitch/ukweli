import {
  ArrowRight,
  Camera,
  CloudOff,
  Fingerprint,
  Link2,
  PenLine,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { BackgroundPaths, Eyebrow, Reveal, ShimmerLink, SpotlightCard, TextRotate } from "@/components/fx";
import { RecentSeals, ScanCard } from "@/components/landing";
import { VerdictIcon } from "@/components/Verdict";

const STEPS = [
  {
    n: "01",
    icon: Camera,
    title: "Capture",
    body: "Take a photo. Your phone computes two fingerprints locally: an exact SHA-256 and a 64-bit perceptual hash. The full-size photo stays on your phone.",
  },
  {
    n: "02",
    icon: PenLine,
    title: "Seal",
    body: "Sign once with your Solana wallet. The fingerprint, your address and a network timestamp are written to a PDA that nobody can edit or delete.",
  },
  {
    n: "03",
    icon: ScanSearch,
    title: "Verify",
    body: "Anyone drops in an image. Exact match, edited copy or no proof at all: answered in seconds, read straight from the chain. No wallet needed.",
  },
];

const VERDICTS = [
  {
    kind: "verified" as const,
    color: "34 197 94",
    title: "Verified original",
    body: "Byte-for-byte the photo that was sealed. Shows who sealed it, and exactly when.",
    ring: "text-verified",
  },
  {
    kind: "edit" as const,
    color: "45 212 191",
    title: "Verified edit",
    body: "Cropped or retouched by the photographer who sealed the original, and linked to it on-chain. Honest edits keep their proof.",
    ring: "text-teal-300",
  },
  {
    kind: "modified" as const,
    color: "245 158 11",
    title: "Modified copy",
    body: "Looks like a sealed photo, but it was recompressed, cropped, filtered or edited. We show you the original.",
    ring: "text-modified",
  },
  {
    kind: "unknown" as const,
    color: "161 161 170",
    title: "No proof of origin",
    body: "Nothing on-chain matches. Not proof of a fake, but a reason to ask where it came from.",
    ring: "text-zinc-300",
  },
];

const STATS = [
  { icon: CloudOff, value: "400px", label: "preview is all that leaves your phone" },
  { icon: Fingerprint, value: "2 hashes", label: "exact SHA-256 + 64-bit perceptual" },
  { icon: Timer, value: "1 signature", label: "to seal, verified free forever" },
  { icon: ShieldCheck, value: "Immutable", label: "timestamp stored on Solana" },
];

const CODE_FIELDS: [string, string, string][] = [
  ["owner", "Pubkey", "who sealed it"],
  ["sha256", "[u8; 32]", "exact fingerprint"],
  ["phash", "u64", "perceptual hash"],
  ["timestamp", "i64", "network clock"],
  ["slot", "u64", ""],
  ["caption", "String", "<= 64 bytes"],
];

export default function Home() {
  return (
    <div className="flex flex-col gap-28">
      {/* ---------- Hero ---------- */}
      <section className="relative">
        <BackgroundPaths className="-top-24 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div className="flex flex-col items-start gap-6">
            <Eyebrow className="animate-fade-up">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-verified opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-verified" />
              </span>
              Live on Solana devnet
            </Eyebrow>

            <h1 className="animate-fade-up text-[2.6rem] font-semibold leading-[1.02] tracking-tight [animation-delay:80ms] sm:text-6xl xl:text-7xl">
              Don&apos;t detect fakes.
              <br />
              <span className="text-zinc-400">Prove what&apos;s </span>
              <TextRotate
                words={["real.", "original.", "untouched.", "true."]}
                className="bg-gradient-to-r from-emerald-300 via-green-400 to-emerald-500 bg-clip-text pb-1 text-transparent"
              />
            </h1>

            <p className="max-w-xl animate-fade-up text-lg leading-relaxed text-zinc-400 [animation-delay:160ms]">
              AI can fake any photo, and fake detectors keep losing that race. <span className="text-zinc-200">Ukweli</span>{" "}
              flips it: photos are sealed on Solana the moment they&apos;re taken, so originals carry proof and everything
              else has to explain itself.
            </p>

            <div className="flex w-full animate-fade-up flex-col gap-3 [animation-delay:240ms] sm:w-auto sm:flex-row">
              <ShimmerLink href="/capture" className="w-full sm:w-auto">
                <Camera className="h-5 w-5" /> Seal a photo
              </ShimmerLink>
              <ShimmerLink href="/verify" variant="ghost" className="w-full sm:w-auto">
                <ScanSearch className="h-5 w-5" /> Verify an image
              </ShimmerLink>
            </div>

            <div className="flex animate-fade-up flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-500 [animation-delay:320ms]">
              <span className="inline-flex items-center gap-1.5">
                <CloudOff className="h-4 w-4" /> Full photo stays on device
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PenLine className="h-4 w-4" /> Wallet-signed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Link2 className="h-4 w-4" /> Shareable proof + QR
              </span>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:200ms]">
            <ScanCard />
          </div>
        </div>
      </section>

      {/* ---------- Stats strip ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 lg:grid-cols-4">
          {STATS.map(({ icon: Icon, value, label }, i) => (
            <Reveal key={value} delay={i * 0.06} className="flex flex-col gap-2 bg-zinc-950 p-5 sm:p-6">
              <Icon className="h-5 w-5 text-verified" />
              <div className="text-xl font-semibold tracking-tight sm:text-2xl">{value}</div>
              <div className="text-sm text-zinc-500">{label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5">
        <Reveal className="mb-10 flex flex-col items-start gap-3">
          <Eyebrow>
            <Sparkles className="h-3.5 w-3.5 text-verified" /> How it works
          </Eyebrow>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Three steps. One truth.</h2>
        </Reveal>
        <div className="relative grid gap-4 md:grid-cols-3">
          {/* connecting beam */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent md:block"
          />
          {STEPS.map(({ n, icon: Icon, title, body }, i) => (
            <Reveal key={n} delay={i * 0.08}>
              <SpotlightCard className="h-full">
                <div className="mb-6 flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-verified shadow-[0_0_30px_-8px_rgba(34,197,94,0.7)]">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="font-mono text-sm text-zinc-600">{n}</span>
                </div>
                <h3 className="mb-2 text-xl font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-zinc-400">{body}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Verdicts ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5">
        <Reveal className="mb-10 flex flex-col items-start gap-3">
          <Eyebrow>
            <ShieldCheck className="h-3.5 w-3.5 text-verified" /> Four possible verdicts
          </Eyebrow>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Every image gets a straight answer.
          </h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VERDICTS.map((v, i) => (
            <Reveal key={v.kind} delay={i * 0.08}>
              <SpotlightCard color={v.color} className="h-full">
                <div
                  className="absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl"
                  style={{ background: `rgb(${v.color} / 0.18)` }}
                  aria-hidden
                />
                <VerdictIcon kind={v.kind} className="mb-6 h-12 w-12" />
                <h3 className={`mb-2 text-xl font-semibold ${v.ring}`}>{v.title}</h3>
                <p className="text-sm leading-relaxed text-zinc-400">{v.body}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Live feed ---------- */}
      <RecentSeals />

      {/* ---------- On-chain ---------- */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 lg:grid-cols-2">
        <Reveal className="flex flex-col items-start gap-4">
          <Eyebrow>
            <Fingerprint className="h-3.5 w-3.5 text-verified" /> What goes on-chain
          </Eyebrow>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Fingerprints, not photos.</h2>
          <p className="leading-relaxed text-zinc-400">
            Each sealed photo gets its own account at a program-derived address seeded by its SHA-256. Anyone can
            recompute the hash, derive the address and read the proof. No server, no database, no trust required. A
            second seal of the same file is impossible.
          </p>
          <p className="text-sm text-zinc-500">
            The only image data that leaves your phone is a 400px preview for the similar-image index. Every index row is copied from the chain.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-950/80 shadow-2xl">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="ml-3 font-mono text-xs text-zinc-500">PDA = [&quot;proof&quot;, sha256]</span>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6">
              <code>
                <span className="text-zinc-500">#[account]</span>
                {"\n"}
                <span className="text-sky-300">pub struct</span> <span className="text-emerald-300">Proof</span> {"{"}
                {"\n"}
                {CODE_FIELDS.map(([name, type, note]) => (
                  <span key={name}>
                    {"  " + (name + ":").padEnd(11)}
                    <span className="text-amber-300">{(type + ",").padEnd(10)}</span>
                    {note && <span className="text-zinc-600">{" // " + note}</span>}
                    {"\n"}
                  </span>
                ))}
                {"}"}
              </code>
            </pre>
          </div>
        </Reveal>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="mx-auto w-full max-w-6xl px-5">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-emerald-400/20 bg-gradient-to-b from-emerald-500/[0.12] to-transparent px-6 py-14 text-center sm:px-12">
            <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">The truth, sealed in one tap.</h2>
              <p className="text-zinc-400">
                Seal your first photo in under a minute. All you need is a Solana wallet on devnet.
              </p>
              <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <ShimmerLink href="/capture" className="w-full sm:w-auto">
                  Start sealing <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </ShimmerLink>
                <ShimmerLink href="/verify" variant="ghost" className="w-full sm:w-auto">
                  Check an image
                </ShimmerLink>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
