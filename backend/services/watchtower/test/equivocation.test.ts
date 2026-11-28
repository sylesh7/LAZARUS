import { describe, expect, it } from "vitest";
import { generatePqcKeypair } from "@qorechain/sdk";
import { keccak256, toBytes, type Address, type Hex } from "viem";
import { dHb } from "@lazarus/core/codec";
import { signDigest, verifyDigest } from "@lazarus/core/pq";

/**
 * The premise the whole equivocation watch rests on, offline: one host key over
 * one (agent, epoch, seq) with two different checkpoints yields two different
 * digests, each of which verifies. That pair is what `reportEquivocation`
 * accepts — and the pair a single honest process can never produce, because it
 * only ever signs one checkpoint per seq.
 */
const D = { chainId: 9800, control: ("0x" + "11".repeat(20)) as Address };
const AGENT = ("0x" + "ab".repeat(32)) as Hex;

const body = (host: Address, checkpoint: Hex, over: Partial<{ epoch: bigint; seq: bigint }> = {}) => ({
  agentId: AGENT,
  epoch: over.epoch ?? 7n,
  seq: over.seq ?? 1_000_042n,
  host,
  leaseUntil: 1n,
  checkpoint,
});

describe("equivocation evidence", () => {
  const kp = generatePqcKeypair();
  const host = ("0x" + "22".repeat(20)) as Address;
  const a = body(host, keccak256(toBytes("fork-A")));
  const b = body(host, keccak256(toBytes("fork-B")));

  it("two forks of one (epoch, seq) are two verifying signatures over two digests", () => {
    const da = dHb(D, a);
    const db = dHb(D, b);
    expect(da).not.toBe(db);
    const sa = signDigest(kp.secretKey, da);
    const sb = signDigest(kp.secretKey, db);
    expect(verifyDigest(kp.publicKey, da, sa)).toBe(true);
    expect(verifyDigest(kp.publicKey, db, sb)).toBe(true);
    // Cross-checking is what stops a reporter from pairing unrelated posts.
    expect(verifyDigest(kp.publicKey, da, sb)).toBe(false);
  });

  it("the same heartbeat posted twice is not equivocation", () => {
    expect(dHb(D, a)).toBe(dHb(D, { ...a }));
  });

  it("a different seq or epoch is not equivocation — the contract requires both to match", () => {
    // Same key, conflicting checkpoints, but a different seq: the chain rejects
    // this with NotEquivocation, so the watch must not pair them either.
    const other = body(host, keccak256(toBytes("fork-B")), { seq: 1_000_043n });
    expect(other.seq).not.toBe(a.seq);
    expect(dHb(D, other)).not.toBe(dHb(D, a));
  });

  it("another host's signature over the same body proves nothing about this host", () => {
    const other = generatePqcKeypair();
    const sig = signDigest(other.secretKey, dHb(D, b));
    expect(verifyDigest(kp.publicKey, dHb(D, b), sig)).toBe(false);
  });
});
