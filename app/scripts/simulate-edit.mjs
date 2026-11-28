// Dev check: simulate register_edit on devnet (no signatures, no state change).
import { readFileSync } from "node:fs";
import anchor from "@coral-xyz/anchor";
import { Connection, PublicKey, Keypair, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import { createHash } from "node:crypto";

const idl = JSON.parse(readFileSync(new URL("../src/idl/ukweli.json", import.meta.url)));
const conn = new Connection("https://api.devnet.solana.com", "confirmed");
const program = new anchor.Program(idl, { connection: conn });
const pid = new PublicKey(idl.address);
const pda = (seed, sha) => PublicKey.findProgramAddressSync([Buffer.from(seed), sha], pid)[0];

const parentSha = Buffer.from(process.argv[2], "hex");
const editSha = createHash("sha256").update("ukweli-simulated-edit-" + Date.now()).digest();

async function simulate(label, owner) {
  const ix = await program.methods
    .registerEdit([...editSha], new anchor.BN("c6c3c98f47470797", 16), "simulated crop", [...parentSha])
    .accountsPartial({ proof: pda("proof", editSha), editLink: pda("edit", editSha), parent: pda("proof", parentSha), owner })
    .instruction();
  const { blockhash } = await conn.getLatestBlockhash();
  const msg = new TransactionMessage({ payerKey: owner, recentBlockhash: blockhash, instructions: [ix] }).compileToV0Message();
  const sim = await conn.simulateTransaction(new VersionedTransaction(msg), { sigVerify: false, replaceRecentBlockhash: true });
  const logs = (sim.value.logs || []).filter((l) => /Instruction:|Error|success|failed|AnchorError/.test(l));
  console.log(`\n${label}: ${sim.value.err ? "REJECTED " + JSON.stringify(sim.value.err) : "SUCCEEDS"}`);
  logs.forEach((l) => console.log("  " + l.slice(0, 160)));
}

const parentAcc = await program.account.proof.fetch(pda("proof", parentSha));
console.log("parent caption:", parentAcc.caption, "owner:", parentAcc.owner.toBase58());
await simulate("A) owner of the original seals an edit", parentAcc.owner);
await simulate("B) a different wallet tries", new PublicKey(process.argv[3]));
