import { AnchorProvider, BN, Program, type Idl, type IdlAccounts } from "@coral-xyz/anchor";
import { Connection, PublicKey, type Commitment } from "@solana/web3.js";
import type { AnchorWallet } from "@solana/wallet-adapter-react";
import idlJson from "@/idl/ukweli.json";
import type { Ukweli } from "@/idl/ukweli";
import { COMMITMENT, PROGRAM_ID, RPC_URL } from "./config";
import { bytesToHex, deriveEditPda, derivePda, hexToBytes, phashToHex } from "./hash";

export type ProofAccount = IdlAccounts<Ukweli>["proof"];
export type EditLinkAccount = IdlAccounts<Ukweli>["editLink"];

/** Max lineage depth we walk (original → edit → edit …). */
export const MAX_LINEAGE_DEPTH = 8;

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

// ---------- Verified edits ----------

/** Seal an edit of a photo the wallet already sealed (`parentShaBytes`). */
export async function registerEdit(
  connection: Connection,
  wallet: AnchorWallet,
  shaBytes: Uint8Array,
  phashHex: string,
  caption: string,
  parentShaBytes: Uint8Array,
): Promise<{ signature: string; pda: PublicKey }> {
  const program = getProgram(connection, wallet);
  const [pda] = derivePda(shaBytes, PROGRAM_ID);
  const [editLink] = deriveEditPda(shaBytes, PROGRAM_ID);
  const [parent] = derivePda(parentShaBytes, PROGRAM_ID);
  const signature = await program.methods
    .registerEdit(Array.from(shaBytes), new BN(phashHex, 16), caption, Array.from(parentShaBytes))
    .accountsPartial({ proof: pda, editLink, parent, owner: wallet.publicKey })
    .rpc({ commitment: COMMITMENT });
  return { signature, pda };
}

/** If this photo was sealed as an edit, return its parent's SHA-256 (hex). */
export async function fetchParentSha(connection: Connection, shaBytes: Uint8Array): Promise<string | null> {
  const program = getProgram(connection);
  const [editLink] = deriveEditPda(shaBytes, PROGRAM_ID);
  const link = await program.account.editLink.fetchNullable(editLink);
  return link ? bytesToHex(Uint8Array.from(link.parentSha256)) : null;
}

/**
 * Walk up the edit chain from a proof to its original.
 * Returns [this, parent, grandparent, …, original], all read from chain.
 */
export async function fetchLineage(connection: Connection, start: ProofView): Promise<ProofView[]> {
  const chain: ProofView[] = [start];
  let current = start;
  for (let i = 0; i < MAX_LINEAGE_DEPTH; i++) {
    const parentSha = await fetchParentSha(connection, hexToBytes(current.sha256));
    if (!parentSha) break;
    const parent = await fetchProofBySha(connection, hexToBytes(parentSha));
    if (!parent) break;
    chain.push(parent);
    current = parent;
  }
  return chain;
}

/** All proofs sealed as direct edits of `parent` (found on-chain via memcmp on EditLink.parent). */
export async function fetchEditsOf(connection: Connection, parentPda: PublicKey): Promise<ProofView[]> {
  const program = getProgram(connection);
  // EditLink layout: discriminator (8) | parent (32) | parent_sha256 (32) | sha256 (32) | bump (1)
  const links = await program.account.editLink.all([{ memcmp: { offset: 8, bytes: parentPda.toBase58() } }]);
  const proofs = await Promise.all(
    links.map((l) => fetchProofBySha(connection, Uint8Array.from(l.account.sha256)).catch(() => null)),
  );
  return proofs.filter((p): p is ProofView => p !== null).sort((a, b) => a.timestamp - b.timestamp);
}
