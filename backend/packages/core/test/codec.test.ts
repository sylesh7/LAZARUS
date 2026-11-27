import { describe, expect, it } from "vitest";
import { decodePost, dHb, dAp, dReg, encodePost, KIND, MAX_POST, PostTooLarge, TYPEHASH } from "../src/codec.js";

const SIG = new Uint8Array(4627).fill(7);
const A = "0x1111111111111111111111111111111111111111" as const;
const B = "0x2222222222222222222222222222222222222222" as const;
const ID = ("0x" + "ab".repeat(32)) as `0x${string}`;
const Z = ("0x" + "00".repeat(32)) as `0x${string}`;
const D = { chainId: 9800, control: "0x3333333333333333333333333333333333333333" as const };

describe("codec", () => {
  it("round-trips a heartbeat and stays under 6 KiB with a full ML-DSA-87 signature", () => {
    const body = { agentId: ID, epoch: 3n, seq: 41n, host: A, leaseUntil: 1234567n, checkpoint: Z, sig: SIG };
    const post = encodePost("HEARTBEAT", body);
    expect(post.length).toBeLessThanOrEqual(MAX_POST);
    expect(post[4]).toBe(KIND.HEARTBEAT);
    const back = decodePost(post)!;
    expect(back.kind).toBe("HEARTBEAT");
    expect(back.body.epoch).toBe(3n);
    expect(back.body.host).toBe(A);
    expect(back.body.sig.length).toBe(2 + 4627 * 2);
  });

  it("an APPROVAL with a full signature fits", () => {
    const post = encodePost("APPROVAL", { agentId: ID, newEpoch: 2n, candidate: A, checkpoint: Z, newWallet: ID, approver: B, sig: SIG });
    expect(post.length).toBeLessThanOrEqual(MAX_POST);
  });

  it("an OWNER_ACTION with a full signature and small params fits", () => {
    const post = encodePost("OWNER_ACTION", { agentId: ID, action: 1, nonce: 1n, params: "0x" + "00".repeat(96), ownerSig: SIG });
    expect(post.length).toBeLessThanOrEqual(MAX_POST);
  });

  it("refuses an oversized post before broadcast", () => {
    expect(() => encodePost("MEMKEY", { agentId: ID, memEpoch: 1n, envelope: new Uint8Array(7000) })).toThrow(PostTooLarge);
  });

  it("ignores non-LAZARUS bytes and garbage", () => {
    expect(decodePost(new Uint8Array([1, 2, 3, 4, 5, 6]))).toBeUndefined();
    expect(decodePost(new Uint8Array([0x4c, 0x5a, 0x52, 0x31, 0x01, 0xff]))).toBeUndefined();
  });

  it("golden digests (freeze these; Phase 8 compares them to Solidity)", () => {
    expect(TYPEHASH.HB).toMatchInlineSnapshot(`"0x70b17bd7d531f4df6e405052513a8d4ebb5d33a97e06b0cdc0c38e870d4be048"`);
    expect(dHb(D, { agentId: ID, epoch: 1n, seq: 1n, host: A, leaseUntil: 100n, checkpoint: Z })).toMatchInlineSnapshot(`"0x143ba579d6f1f72623f734880a11bdc0887e6c5e39f40c946fadfc80fbe4000c"`);
    expect(dAp(D, { agentId: ID, newEpoch: 2n, candidate: A, checkpoint: Z, newWallet: ID, approver: B })).toMatchInlineSnapshot(`"0xb72ed6d2df5666febea5642b950dc0e2c27c2d04a879a67626ae39390b1fb74c"`);
    expect(
      dReg(D, { agentId: ID, ownerPubkey: new Uint8Array(2592).fill(1), hosts: [A, B], threshold: 2, wallet: ID, leaseBlocks: 15n, graceBlocks: 6n }),
    ).toMatchInlineSnapshot(`"0x357efb6372073486eda2c952e80ab331076507b8ea68e76010b7ee173402ed16"`);
  });
});
