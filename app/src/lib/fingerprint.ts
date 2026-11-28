"use client";

import { dhash, sha256 } from "./hash";

export interface Fingerprint {
  shaBytes: Uint8Array;
  shaHex: string;
  phashHex: string;
}

/** Compute both fingerprints of an image file, fully in the browser. */
export async function fingerprint(file: File): Promise<Fingerprint> {
  const [s, d] = await Promise.all([sha256(file), dhash(file)]);
  return { shaBytes: s.bytes, shaHex: s.hex, phashHex: d.hex };
}
