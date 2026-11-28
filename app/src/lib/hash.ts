import { PublicKey } from "@solana/web3.js";

/** Result of hashing raw bytes with SHA-256. */
export interface Sha256Result {
  bytes: Uint8Array; // length 32
  hex: string; // 64 lowercase hex chars
}

/** Result of the 64-bit difference hash. */
export interface DHashResult {
  value: bigint; // unsigned 64-bit
  hex: string; // 16 lowercase hex chars
}

export const DHASH_W = 9;
export const DHASH_H = 8;

// ---------- hex helpers ----------

export function bytesToHex(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += b.toString(16).padStart(2, "0");
  return s;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/.test(clean)) {
    throw new Error("Invalid hex string");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function isSha256Hex(s: string): boolean {
  return /^[0-9a-f]{64}$/.test(s);
}

export function isPhashHex(s: string): boolean {
  return /^[0-9a-f]{16}$/.test(s);
}

export function phashToHex(value: bigint): string {
  return (value & 0xffff_ffff_ffff_ffffn).toString(16).padStart(16, "0");
}

export function phashFromHex(hex: string): bigint {
  if (!isPhashHex(hex.toLowerCase())) throw new Error("Invalid 64-bit hash hex");
  return BigInt("0x" + hex);
}

// ---------- 1. SHA-256 over raw file bytes ----------

export async function sha256(input: Blob | ArrayBuffer | Uint8Array): Promise<Sha256Result> {
  let data: ArrayBuffer;
  if (input instanceof Uint8Array) {
    data = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer;
  } else if (input instanceof ArrayBuffer) {
    data = input;
  } else {
    data = await input.arrayBuffer();
  }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return { bytes: digest, hex: bytesToHex(digest) };
}

// ---------- 2. dHash (64-bit difference hash) ----------

/**
 * Pure dHash core: takes RGBA pixels of a 9x8 image and returns 64 bits.
 * For each of 8 rows, compare pixel x with x+1 (left brighter than right = 1).
 * Bit order: row-major, most-significant bit first.
 */
export function dhashFromRgba(rgba: Uint8ClampedArray | Uint8Array, width = DHASH_W, height = DHASH_H): DHashResult {
  if (width !== DHASH_W || height !== DHASH_H) throw new Error("dHash expects a 9x8 image");
  if (rgba.length !== width * height * 4) throw new Error("RGBA buffer has wrong length");

  const gray = new Float64Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  let value = 0n;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width - 1; x++) {
      const left = gray[y * width + x];
      const right = gray[y * width + x + 1];
      value = (value << 1n) | (left > right ? 1n : 0n);
    }
  }
  return { value, hex: phashToHex(value) };
}

/**
 * Browser dHash: decode the image (respecting EXIF orientation), downscale
 * onto a 9x8 canvas with high-quality smoothing and hash the pixels.
 */
export async function dhash(file: Blob): Promise<DHashResult> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const canvas = makeCanvas(DHASH_W, DHASH_H);
    const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, DHASH_W, DHASH_H);
    const { data } = ctx.getImageData(0, 0, DHASH_W, DHASH_H);
    return dhashFromRgba(data);
  } finally {
    bitmap.close();
  }
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- 3. Hamming distance ----------

/** Number of differing bits between two 16-char hex hashes (0..64). */
export function hamming(aHex: string, bHex: string): number {
  let x = phashFromHex(aHex) ^ phashFromHex(bHex);
  let count = 0;
  while (x) {
    x &= x - 1n;
    count++;
  }
  return count;
}

// ---------- 4. PDA ----------

export const PROOF_SEED = new TextEncoder().encode("proof");
export const EDIT_SEED = new TextEncoder().encode("edit");

export function derivePda(sha256Bytes: Uint8Array, programId: PublicKey | string): [PublicKey, number] {
  if (sha256Bytes.length !== 32) throw new Error("sha256 must be 32 bytes");
  const pid = typeof programId === "string" ? new PublicKey(programId) : programId;
  return PublicKey.findProgramAddressSync([PROOF_SEED, sha256Bytes], pid);
}

/** EditLink PDA for an edited photo: seeds ["edit", sha256 of the edit]. */
export function deriveEditPda(sha256Bytes: Uint8Array, programId: PublicKey | string): [PublicKey, number] {
  if (sha256Bytes.length !== 32) throw new Error("sha256 must be 32 bytes");
  const pid = typeof programId === "string" ? new PublicKey(programId) : programId;
  return PublicKey.findProgramAddressSync([EDIT_SEED, sha256Bytes], pid);
}

// ---------- thumbnails (browser only) ----------

/** Downscale to a JPEG data URL whose longest side is at most `max` px. */
export async function makeThumbnail(file: Blob, max = 400, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    bitmap.close();
  }
}
