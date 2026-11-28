import { describe, expect, it } from "vitest";
import { PublicKey } from "@solana/web3.js";
import {
  bytesToHex,
  derivePda,
  dhashFromRgba,
  hamming,
  hexToBytes,
  phashFromHex,
  phashToHex,
  sha256,
} from "./hash";

const PROGRAM_ID = new PublicKey("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

/** Deterministic pseudo-random 9x8 RGBA image. */
function fakeImage(seed: number): Uint8ClampedArray {
  const px = new Uint8ClampedArray(9 * 8 * 4);
  let s = seed;
  for (let i = 0; i < px.length; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    px[i] = i % 4 === 3 ? 255 : s & 0xff;
  }
  return px;
}

describe("sha256", () => {
  it("matches the known vector for 'abc'", async () => {
    const { hex, bytes } = await sha256(new TextEncoder().encode("abc"));
    expect(hex).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(bytes).toHaveLength(32);
  });

  it("is deterministic and accepts Blob/ArrayBuffer/Uint8Array", async () => {
    const data = new Uint8Array([1, 2, 3, 4, 5]);
    const a = await sha256(data);
    const b = await sha256(data.buffer.slice(0));
    const c = await sha256(new Blob([data]));
    expect(a.hex).toBe(b.hex);
    expect(a.hex).toBe(c.hex);
  });

  it("hashes only the view of a subarray", async () => {
    const big = new Uint8Array([9, 9, 1, 2, 3, 9]);
    expect((await sha256(big.subarray(2, 5))).hex).toBe((await sha256(new Uint8Array([1, 2, 3]))).hex);
  });
});

describe("dHash", () => {
  it("is deterministic", () => {
    const a = dhashFromRgba(fakeImage(42));
    const b = dhashFromRgba(fakeImage(42));
    expect(a.hex).toBe(b.hex);
    expect(a.value).toBe(b.value);
    expect(a.hex).toMatch(/^[0-9a-f]{16}$/);
  });

  it("left > right gives 1 bits, otherwise 0", () => {
    const desc = new Uint8ClampedArray(9 * 8 * 4);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 9; x++) {
        const i = (y * 9 + x) * 4;
        desc[i] = desc[i + 1] = desc[i + 2] = 255 - x * 20;
        desc[i + 3] = 255;
      }
    expect(dhashFromRgba(desc).hex).toBe("ffffffffffffffff");

    const flat = new Uint8ClampedArray(9 * 8 * 4).fill(128);
    expect(dhashFromRgba(flat).hex).toBe("0000000000000000");
  });

  it("small pixel noise moves only a few bits", () => {
    const img = fakeImage(7);
    const noisy = img.slice();
    noisy[0] = Math.min(255, noisy[0] + 1);
    expect(hamming(dhashFromRgba(img).hex, dhashFromRgba(noisy).hex)).toBeLessThanOrEqual(2);
  });

  it("rejects wrong sizes", () => {
    expect(() => dhashFromRgba(new Uint8ClampedArray(10))).toThrow();
  });
});

describe("hamming", () => {
  it("is 0 for identical hashes", () => {
    expect(hamming("0123456789abcdef", "0123456789abcdef")).toBe(0);
  });
  it("counts differing bits", () => {
    expect(hamming("0000000000000000", "ffffffffffffffff")).toBe(64);
    expect(hamming("0000000000000000", "0000000000000001")).toBe(1);
    expect(hamming("f000000000000000", "0000000000000000")).toBe(4);
  });
});

describe("hex round-trip", () => {
  it("bytes <-> hex", () => {
    const bytes = new Uint8Array([0, 1, 15, 16, 127, 128, 254, 255]);
    expect(bytesToHex(bytes)).toBe("00010f107f80feff");
    expect(hexToBytes(bytesToHex(bytes))).toEqual(bytes);
  });
  it("phash bigint <-> hex keeps leading zeros and full 64 bits", () => {
    for (const v of [0n, 1n, 0xabcn, 0xffff_ffff_ffff_ffffn, 0x8000_0000_0000_0000n]) {
      const hex = phashToHex(v);
      expect(hex).toHaveLength(16);
      expect(phashFromHex(hex)).toBe(v);
    }
  });
  it("rejects bad hex", () => {
    expect(() => hexToBytes("abc")).toThrow();
    expect(() => hexToBytes("zz")).toThrow();
    expect(() => phashFromHex("123")).toThrow();
  });
});

describe("derivePda", () => {
  it("is deterministic and matches findProgramAddressSync", async () => {
    const { bytes } = await sha256(new TextEncoder().encode("hello"));
    const [a, bumpA] = derivePda(bytes, PROGRAM_ID);
    const [b, bumpB] = derivePda(bytes, PROGRAM_ID.toBase58());
    const [expected] = PublicKey.findProgramAddressSync([Buffer.from("proof"), Buffer.from(bytes)], PROGRAM_ID);
    expect(a.equals(b)).toBe(true);
    expect(bumpA).toBe(bumpB);
    expect(a.equals(expected)).toBe(true);
  });
  it("differs for different hashes", async () => {
    const [a] = derivePda((await sha256(new Uint8Array([1]))).bytes, PROGRAM_ID);
    const [b] = derivePda((await sha256(new Uint8Array([2]))).bytes, PROGRAM_ID);
    expect(a.equals(b)).toBe(false);
  });
  it("rejects wrong length", () => {
    expect(() => derivePda(new Uint8Array(31), PROGRAM_ID)).toThrow();
  });
});
