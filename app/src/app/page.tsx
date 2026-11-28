import Link from "next/link";
import { VerdictLegend } from "@/components/Verdict";

const STEPS = [
  {
    n: "1",
    title: "Capture",
    body: "Take a photo. Your phone computes its fingerprint locally. The photo never leaves your device.",
  },
  {
    n: "2",
    title: "Seal",
    body: "Sign with your Solana wallet. The fingerprint and a timestamp go on-chain, where nobody can change them.",
  },
  {
    n: "3",
    title: "Verify",
    body: "Anyone can drop in an image and see if it is the original, an edited copy, or has no proof at all.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-12 pt-10">
      <section className="flex flex-col gap-5">
        <span className="w-fit rounded-full border border-verified/40 bg-verified/10 px-3 py-1 text-xs font-medium text-verified">
          Proof of origin on Solana
        </span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Don&apos;t detect fakes.
          <br />
          <span className="text-verified">Prove what&apos;s real.</span>
        </h1>
        <p className="text-lg text-zinc-400">
          AI can now fake any photo, and fake detectors keep losing that race. Ukweli works the other way round: it seals
          real photos the moment they are taken, so originals carry proof and everything else has to explain itself.
        </p>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <Link
            href="/capture"
            className="grid h-14 place-items-center rounded-xl bg-verified text-base font-semibold text-zinc-950 active:scale-[0.99]"
          >
            Capture a photo
          </Link>
          <Link
            href="/verify"
            className="grid h-14 place-items-center rounded-xl border border-zinc-700 bg-zinc-900 text-base font-semibold active:scale-[0.99]"
          >
            Verify an image
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">How it works</h2>
        <ol className="grid gap-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-zinc-800 font-bold text-verified">
                {s.n}
              </span>
              <div>
                <div className="font-semibold">{s.title}</div>
                <div className="text-sm text-zinc-400">{s.body}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Three possible verdicts</h2>
        <VerdictLegend />
      </section>

      <section className="rounded-xl border border-zinc-800 p-4 text-sm text-zinc-400">
        <div className="mb-1 font-semibold text-zinc-200">What goes on-chain?</div>
        Only a SHA-256 fingerprint of the exact file, a 64-bit perceptual hash, your wallet address, the time, and an
        optional caption. Not the photo itself.
      </section>
    </div>
  );
}
