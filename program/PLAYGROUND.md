# Deploying `ukweli` with Solana Playground

1. Open https://beta.solpg.io and click **Create a new project** → choose **Anchor (Rust)**, name it `ukweli`.
2. Open `src/lib.rs` in Playground, delete everything, and paste the full contents of [`src/lib.rs`](src/lib.rs).
3. Bottom-left: click the wallet chip ("Not connected") → create/import a Playground wallet. Make sure the cluster (bottom bar) is **devnet**.
4. Get devnet SOL for that wallet: in the Playground terminal run `solana airdrop 2` (or use https://faucet.solana.com). Deploying needs ~2 SOL.
5. Left sidebar → **Build & Deploy** (wrench icon) → **Build**. Playground fills in `declare_id!` with your program address.
6. Click **Deploy**. When it finishes, copy the **Program ID** shown in that panel.
7. Send back the Program ID (and, optionally, the IDL: Build & Deploy panel → **Export IDL**).

Then set it in `app/.env.local`:

```
NEXT_PUBLIC_PROGRAM_ID=<your program id>
```

The app ships with a hand-written IDL (`app/src/idl/ukweli.json`) that matches this program byte-for-byte
(discriminators are derived from names, not addresses), so only the Program ID is strictly required.
