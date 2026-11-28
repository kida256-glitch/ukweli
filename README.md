# Ukweli: prove what's real

> *Ukweli* is Swahili for **truth**.

**Don't detect fakes. Prove what's real.** AI can fake any photo, and fake detectors keep losing that race.
Ukweli works the other way round: it **proves originals**. When a photo is taken, the app fingerprints it
in the browser, the photographer signs with their Solana wallet, and the fingerprint is stored on Solana with
a timestamp nobody can change. Later, anyone can check any image and get one of four verdicts:

| Verdict | Meaning |
|---|---|
| 🟢 **Verified original** | Byte-for-byte match with a sealed photo. Shows who sealed it and when. |
| 🩵 **Verified edit of a verified original** | An edited version (crop, resize, retouch) that the *same photographer* sealed and linked to their original on-chain. Shows the full provenance chain. |
| 🟠 **Modified copy of a verified original** | Perceptually similar to a sealed photo but not identical (recompressed, cropped, filtered, edited). |
| ⚪ **No proof of origin** | Nothing on-chain matches. Treat with caution. |

Built for the Dev3pack Solana hackathon.

- **Live app:** https://ukweli-indol.vercel.app
- **Program (devnet):** [`38ktdWmzQPrFeDjQAb4DoT5AHbRHoZsvEuN6deGX4bEL`](https://explorer.solana.com/address/38ktdWmzQPrFeDjQAb4DoT5AHbRHoZsvEuN6deGX4bEL?cluster=devnet)
- **Source:** https://github.com/kida256-glitch/ukweli

## How it works

```
 Capture (browser)                 Seal (Solana devnet)                    Verify (browser)
 ─────────────────                 ────────────────────                    ────────────────
 photo ─┬─ SHA-256(raw bytes) ──►  register_proof(sha256, phash, caption)  any image ─► SHA-256 ─► PDA lookup ─► 🟢
        └─ dHash 64-bit (9x8)      PDA = ["proof", sha256]                          └─► dHash ─► /api/similar ─► 🟠
                                   stores owner, time, slot                                          (re-checked on-chain)
                                         │                                                          nothing ─► ⚪
                                         ▼
                              /api/index reads the PDA FROM CHAIN
                              and writes a Supabase index row
                              (+ 400px preview)        
```

- **Solana is the source of truth.** Exact verification reads the PDA straight from chain: no server involved.
- **Supabase is only an index** for fast perceptual-similarity search and thumbnails. The `/api/index` route never trusts
  the client: it reads owner/phash/caption from the on-chain account and checks the transaction touched that PDA.
  Amber candidates from the index are re-confirmed on-chain before being shown.
- **Privacy:** the full-size photo never leaves the device. Sealing uploads only a 400px JPEG preview to the public
  similar-image index; verifying uploads nothing (only the 16-character perceptual hash is sent to search).

## Repo layout

```
program/   Anchor program `ukweli` (single file src/lib.rs, Solana Playground compatible)
app/       Next.js 15 (App Router, TypeScript, Tailwind v4)
supabase/  migration.sql (proofs table, RLS, thumbnails bucket)
```

### On-chain program

- `Proof` account: `owner`, `sha256 [u8;32]`, `phash u64`, `timestamp i64`, `slot u64`, `caption String (≤64 bytes)`, `bump`.
  Size via `InitSpace`.
- PDA seeds `[b"proof", sha256]`: one proof per exact image, discoverable by anyone who recomputes the hash.
- `register_proof(sha256, phash, caption)`: signer pays. `init` makes a second registration of the same hash fail.
  Emits `ProofRegistered`.
- **Verified edits:** `register_edit(sha256, phash, caption, parent_sha256)` seals an edited file as a normal `Proof`
  *and* creates an `EditLink` at `[b"edit", sha256]` → `{ parent, parent_sha256, sha256, bump }`. The parent must be
  a sealed proof whose `owner` is the signer (`has_one = owner`), so nobody can pass off their doctored copy as an
  official edit. Edits can be chained (edit of an edit). Clients walk the chain upward via `EditLink.parent_sha256`,
  and list all edits of a photo with one `getProgramAccounts` + `memcmp` on `EditLink.parent` (offset 8).
  Emits `EditRegistered`.
- Errors: `CaptionTooLong`, `NotParentOwner`, `EditOfItself`.

## Running it

### 1. Deploy the program (Solana Playground)

See [program/PLAYGROUND.md](program/PLAYGROUND.md). In short: paste `program/src/lib.rs` into a new Anchor project on
https://beta.solpg.io, switch to devnet, airdrop, **Build**, **Deploy**, copy the Program ID.

The app ships with a matching IDL (`app/src/idl/ukweli.json`), so only the Program ID is needed. If you replace the
IDL with one exported from Playground, run `node scripts/gen-idl-types.mjs` in `app/` to regenerate the TS types.

### 2. Supabase

1. Create a project at https://supabase.com.
2. SQL editor → paste and run [`supabase/migration.sql`](supabase/migration.sql).
3. Copy the URL, anon key and service-role key (Project Settings → API).

### 3. App

```bash
cd app
cp .env.local.example .env.local   # fill in values
npm install --legacy-peer-deps
npm run dev                        # http://localhost:3000
npm test                           # vitest unit tests for the hashing library
npm run build
```

| Env var | Purpose |
|---|---|
| `NEXT_PUBLIC_RPC_URL` | Devnet RPC (default `https://api.devnet.solana.com`) |
| `NEXT_PUBLIC_PROGRAM_ID` | Deployed `ukweli` program ID |
| `NEXT_PUBLIC_SITE_URL` | Optional public URL used in QR codes |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Read-only index access |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only**, used by `/api/index` to write rows |

Wallets: Phantom, Solflare and Solana Mobile Wallet Adapter (Android, e.g. Seeker/Saga).
To test on a phone, use the deployed site (wallets need HTTPS). The Vercel project is connected to this repo
with root directory `app`: every push to `main` deploys to production, and other branches get preview URLs.
Set the env vars above in the Vercel project settings.

## Pages and API

| Route | What it does |
|---|---|
| `/` | Landing page, how it works, the four verdicts, live feed of recent seals |
| `/capture` | Connect wallet → take/choose photo → fingerprint locally → caption → **Seal on Solana** → QR + proof link |
| `/verify` | Choose any image → exact on-chain check → similarity search → verdict |
| `/proof/[sha256]` | Shareable certificate read directly from chain: provenance chain for edits, list of verified edits for originals |
| `GET /api/mine?owner=` | A wallet's sealed photos (to suggest the parent when sealing an edit) |
| `GET /api/recent` | Latest sealed photos for the landing-page feed |
| `POST /api/index` | `{ sha256, txSignature, thumbnail? }` → validates on-chain, then indexes |
| `GET /api/similar?phash=HEX` | Top 5 indexed proofs with Hamming distance ≤ 12 |

## Fingerprints

- **SHA-256** of the raw file bytes (`crypto.subtle`). Any change to the file changes it.
- **dHash (64-bit)**: decode with EXIF orientation, downscale to 9×8 with high-quality smoothing, grayscale
  (0.299R + 0.587G + 0.114B), compare each pixel with its right neighbour. Survives recompression, resizing and
  light edits, so it powers the amber verdict. Threshold: ≤ 12 of 64 bits.

## Limitations (honest)

- Sealing proves *when* and *by whom* a file was registered, not that the scene was real. Combine it with trusted
  capture devices (e.g. Solana Mobile Seed Vault) for stronger guarantees.
- dHash is a lightweight perceptual hash: heavy crops or rotations can fall outside the threshold, and very simple
  images can collide. Amber results always show the sealed original so a human can compare them.
- Similarity search scans the index in JS, which is fine at hackathon scale. At scale, use BK-trees or pgvector with bit vectors.
- Some privacy browsers add noise to canvas reads, which can shift the perceptual hash slightly.

## License

MIT, see [LICENSE](LICENSE).
