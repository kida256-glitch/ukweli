import { AnchorProvider, BN, Program, type Idl, type IdlAccounts } from "@coral-xyz/anchor";
import { Connection, PublicKey, type Commitment } from "@solana/web3.js";
import type { AnchorWallet } from "@solana/wallet-adapter-react";
import idlJson from "@/idl/ukweli.json";
import type { Ukweli } from "@/idl/ukweli";
import { COMMITMENT, PROGRAM_ID, RPC_URL } from "./config";
import { bytesToHex, derivePda, phashToHex } from "./hash";

export type ProofAccount = IdlAccounts<Ukweli>["proof"];

/** Plain, JSON-friendly view of an on-chain Proof. */
export interface ProofView {
  pda: string;
  owner: string;
  sha256: string;
  phash: string;
  timestamp: number; // unix seconds
  slot: number;
  caption: string;
}

/** The IDL with the configured program address patched in. */
export function getIdl(programId: PublicKey = PROGRAM_ID): Ukweli {
  return { ...(idlJson as unknown as Ukweli), address: programId.toBase58() } as Ukweli;
}

export function getConnection(commitment: Commitment = COMMITMENT) {
  return new Connection(RPC_URL, commitment);
}

/** Typed program client. Pass a wallet to send transactions; omit for read-only use. */
export function getProgram(connection: Connection, wallet?: AnchorWallet): Program<Ukweli> {
  const idl = getIdl() as unknown as Idl;
  if (wallet) {
    const provider = new AnchorProvider(connection, wallet, { commitment: COMMITMENT });
    return new Program(idl, provider) as unknown as Program<Ukweli>;
  }
  return new Program(idl, { connection }) as unknown as Program<Ukweli>;
}

export function toProofView(pda: PublicKey, acc: ProofAccount): ProofView {
  return {
    pda: pda.toBase58(),
    owner: acc.owner.toBase58(),
    sha256: bytesToHex(Uint8Array.from(acc.sha256)),
    phash: phashToHex(BigInt(acc.phash.toString())),
    timestamp: Number(acc.timestamp.toString()),
    slot: Number(acc.slot.toString()),
    caption: acc.caption,
  };
}

/** Fetch a proof straight from chain by its SHA-256. Returns null if not sealed. */
export async function fetchProofBySha(
  connection: Connection,
  shaBytes: Uint8Array,
): Promise<ProofView | null> {
  const program = getProgram(connection);
  const [pda] = derivePda(shaBytes, PROGRAM_ID);
  const acc = await program.account.proof.fetchNullable(pda);
  return acc ? toProofView(pda, acc) : null;
}

/** Build + send register_proof. Returns the transaction signature. */
export async function registerProof(
  connection: Connection,
  wallet: AnchorWallet,
  shaBytes: Uint8Array,
  phashHex: string,
  caption: string,
): Promise<{ signature: string; pda: PublicKey }> {
  const program = getProgram(connection, wallet);
  const [pda] = derivePda(shaBytes, PROGRAM_ID);
  const signature = await program.methods
    .registerProof(Array.from(shaBytes), new BN(phashHex, 16), caption)
    .accountsPartial({ proof: pda, owner: wallet.publicKey })
    .rpc({ commitment: COMMITMENT });
  return { signature, pda };
}
