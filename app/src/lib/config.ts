import { PublicKey } from "@solana/web3.js";

export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";
export const COMMITMENT = "confirmed" as const;

const PLACEHOLDER_PROGRAM_ID = "11111111111111111111111111111111";
const rawProgramId = process.env.NEXT_PUBLIC_PROGRAM_ID || PLACEHOLDER_PROGRAM_ID;

export const PROGRAM_ID = new PublicKey(rawProgramId);
/** True until a real program ID is configured. */
export const PROGRAM_NOT_CONFIGURED = rawProgramId === PLACEHOLDER_PROGRAM_ID;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "";

/** Max Hamming distance (out of 64 bits) for "modified copy". */
export const SIMILARITY_THRESHOLD = 12;

export const MAX_CAPTION_BYTES = 64;

export function explorerTx(sig: string) {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}
export function explorerAddress(addr: string) {
  return `https://explorer.solana.com/address/${addr}?cluster=devnet`;
}
