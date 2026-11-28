import { describe, expect, it } from "vitest";
import { BN } from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { getConnection, getProgram, toProofView } from "./program";
import { deriveEditPda, derivePda, sha256 } from "./hash";
import { PROGRAM_ID } from "./config";

describe("IDL matches the Rust program layout", () => {
  it("encodes register_proof as disc(8) | sha256(32) | phash u64 LE | caption (u32 len + utf8)", async () => {
    const program = getProgram(getConnection());
    const { bytes } = await sha256(new TextEncoder().encode("photo"));
    const owner = Keypair.generate().publicKey;
    const [pda] = derivePda(bytes, PROGRAM_ID);

    const ix = await program.methods
      .registerProof(Array.from(bytes), new BN("0123456789abcdef", 16), "hi")
      .accountsPartial({ proof: pda, owner })
      .instruction();

    expect(Array.from(ix.data.subarray(0, 8))).toEqual([43, 48, 52, 243, 220, 114, 88, 200]);
    expect(Array.from(ix.data.subarray(8, 40))).toEqual(Array.from(bytes));
    expect(ix.data.readBigUInt64LE(40)).toBe(0x0123456789abcdefn);
    expect(ix.data.readUInt32LE(48)).toBe(2);
    expect(ix.data.subarray(52).toString()).toBe("hi");
    expect(ix.data.length).toBe(54);

    expect(ix.keys.map((k) => [k.pubkey.toBase58(), k.isSigner, k.isWritable])).toEqual([
      [pda.toBase58(), false, true],
      [owner.toBase58(), true, true],
      ["11111111111111111111111111111111", false, false],
    ]);
  });

  it("decodes a Proof account laid out like the Rust struct", async () => {
    const owner = Keypair.generate().publicKey;
    const { bytes } = await sha256(new TextEncoder().encode("photo"));
    const caption = Buffer.from("Nairobi");
    const buf = Buffer.alloc(8 + 32 + 32 + 8 + 8 + 8 + 4 + caption.length + 1);
    let o = 0;
    Buffer.from([163, 35, 13, 71, 15, 128, 63, 82]).copy(buf, o); o += 8;
    owner.toBuffer().copy(buf, o); o += 32;
    Buffer.from(bytes).copy(buf, o); o += 32;
    buf.writeBigUInt64LE(0xfedcba9876543210n, o); o += 8;
    buf.writeBigInt64LE(1764000000n, o); o += 8;
    buf.writeBigUInt64LE(123456n, o); o += 8;
    buf.writeUInt32LE(caption.length, o); o += 4;
    caption.copy(buf, o); o += caption.length;
    buf.writeUInt8(254, o);

    const coder = getProgram(getConnection()).coder.accounts;
    const acc = coder.decode("proof", buf);
    const view = toProofView(new PublicKey(PROGRAM_ID), acc);
    expect(view.owner).toBe(owner.toBase58());
    expect(view.phash).toBe("fedcba9876543210");
    expect(view.timestamp).toBe(1764000000);
    expect(view.slot).toBe(123456);
    expect(view.caption).toBe("Nairobi");
    expect(acc.bump).toBe(254);
  });
});

describe("verified edits: IDL matches the Rust layout", () => {
  it("encodes register_edit as disc | sha256 | phash | caption | parent_sha256 with 5 accounts", async () => {
    const program = getProgram(getConnection());
    const edit = (await sha256(new TextEncoder().encode("edited"))).bytes;
    const parentSha = (await sha256(new TextEncoder().encode("original"))).bytes;
    const owner = Keypair.generate().publicKey;
    const [proof] = derivePda(edit, PROGRAM_ID);
    const [editLink] = deriveEditPda(edit, PROGRAM_ID);
    const [parent] = derivePda(parentSha, PROGRAM_ID);

    const ix = await program.methods
      .registerEdit(Array.from(edit), new BN("00000000000000ff", 16), "crop", Array.from(parentSha))
      .accountsPartial({ proof, editLink, parent, owner })
      .instruction();

    expect(Array.from(ix.data.subarray(0, 8))).toEqual([153, 128, 54, 230, 28, 33, 211, 34]);
    expect(Array.from(ix.data.subarray(8, 40))).toEqual(Array.from(edit));
    expect(ix.data.readBigUInt64LE(40)).toBe(0xffn);
    expect(ix.data.readUInt32LE(48)).toBe(4);
    expect(ix.data.subarray(52, 56).toString()).toBe("crop");
    expect(Array.from(ix.data.subarray(56, 88))).toEqual(Array.from(parentSha));
    expect(ix.data.length).toBe(88);

    expect(ix.keys.map((k) => [k.pubkey.toBase58(), k.isSigner, k.isWritable])).toEqual([
      [proof.toBase58(), false, true],
      [editLink.toBase58(), false, true],
      [parent.toBase58(), false, false],
      [owner.toBase58(), true, true],
      ["11111111111111111111111111111111", false, false],
    ]);
  });

  it("decodes an EditLink laid out like the Rust struct", async () => {
    const parent = Keypair.generate().publicKey;
    const parentSha = (await sha256(new TextEncoder().encode("original"))).bytes;
    const editSha = (await sha256(new TextEncoder().encode("edited"))).bytes;
    const buf = Buffer.concat([
      Buffer.from([41, 71, 223, 8, 106, 137, 178, 98]),
      parent.toBuffer(),
      Buffer.from(parentSha),
      Buffer.from(editSha),
      Buffer.from([253]),
    ]);
    const link = getProgram(getConnection()).coder.accounts.decode("editLink", buf);
    expect(link.parent.toBase58()).toBe(parent.toBase58());
    expect(Array.from(link.parentSha256)).toEqual(Array.from(parentSha));
    expect(Array.from(link.sha256)).toEqual(Array.from(editSha));
    expect(link.bump).toBe(253);
    // memcmp offset used by fetchEditsOf
    expect(buf.subarray(8, 40).equals(parent.toBuffer())).toBe(true);
  });

  it("edit PDA differs from proof PDA for the same hash", async () => {
    const h = (await sha256(new TextEncoder().encode("x"))).bytes;
    expect(deriveEditPda(h, PROGRAM_ID)[0].equals(derivePda(h, PROGRAM_ID)[0])).toBe(false);
  });
});
