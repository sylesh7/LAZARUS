import { describe, expect, it } from "vitest";
import { generatePqcKeypair } from "@qorechain/sdk";
import { generateSealKeys } from "@qorechain/qoreseal";
import { keccak256, toBytes } from "viem";
import { signDigest, verifyDigest } from "../src/pq.js";
import { newWalletSeed, rebuildSeed, splitSeed, walletAccountId } from "../src/shards.js";
import { openShare, sealShare, sealMemKey, openMemKey, sealSnapshot, openSnapshot } from "../src/seal.js";
import { encodePost, MAX_POST } from "../src/codec.js";

const ID = ("0x" + "cd".repeat(32)) as `0x${string}`;

describe("ML-DSA-87 digests", () => {
  it("signs deterministically and verifies; a flipped bit fails", () => {
    const kp = generatePqcKeypair();
    const d = keccak256(toBytes("hello"));
    const s1 = signDigest(kp.secretKey, d);
    const s2 = signDigest(kp.secretKey, d);
    expect(s1).toBe(s2);
    expect(verifyDigest(kp.publicKey, d, s1)).toBe(true);
    const bad = (s1.slice(0, 10) + (s1[10] === "0" ? "1" : "0") + s1.slice(11)) as `0x${string}`;
    expect(verifyDigest(kp.publicKey, d, bad)).toBe(false);
  });
});

describe("Shamir 3-of-5", () => {
  it("any 3 shares rebuild and verify; 2 do not; a corrupted share is caught", async () => {
    const { seed, accountId } = newWalletSeed();
    const shares = await splitSeed(seed);
    expect(shares).toHaveLength(5);
    const back = await rebuildSeed([shares[4], shares[1], shares[2]], accountId);
    expect(walletAccountId(back)).toBe(accountId);
    await expect(rebuildSeed([shares[0], shares[1]], accountId)).rejects.toThrow(/need 3/);
    const bad = Uint8Array.from(shares[0]);
    bad[3] ^= 0xff;
    await expect(rebuildSeed([bad, shares[1], shares[2]], accountId)).rejects.toThrow(/does not match/);
  });
});

describe("QoreSeal", () => {
  it("seals a share to one host; only that host opens it; the SHARD post fits", () => {
    const host = generateSealKeys();
    const other = generateSealKeys();
    const share = new Uint8Array(33).fill(9);
    const env = sealShare({ agentId: ID, epoch: 1n, index: 2, phase: "deal", share, recipientKem: host.mlkemPublicKey });
    expect(openShare({ agentId: ID, epoch: 1n, index: 2, phase: "deal", envelope: env, keys: host })).toEqual(share);
    expect(() => openShare({ agentId: ID, epoch: 1n, index: 2, phase: "deal", envelope: env, keys: other })).toThrow();
    expect(() => openShare({ agentId: ID, epoch: 2n, index: 2, phase: "deal", envelope: env, keys: host })).toThrow();
    const post = encodePost("SHARD_DEAL", { agentId: ID, dealEpoch: 1n, to: "0x1111111111111111111111111111111111111111", index: 2, envelope: env });
    expect(post.length).toBeLessThanOrEqual(MAX_POST);
  });

  it("memory key to 3 recipients fits one MEMKEY post; snapshot round-trips", () => {
    const r = [generateSealKeys(), generateSealKeys(), generateSealKeys()];
    const epochKey = { epoch: 1n, key: new Uint8Array(32).fill(5) };
    const env = sealMemKey(ID, epochKey, r.map((x) => x.mlkemPublicKey));
    expect(encodePost("MEMKEY", { agentId: ID, memEpoch: 1n, envelope: env }).length).toBeLessThanOrEqual(MAX_POST);
    const got = openMemKey(ID, env, r[1]);
    expect(got.epoch).toBe(1n);
    const snap = sealSnapshot(ID, got, 7n, new TextEncoder().encode('{"nodes":[]}'));
    const opened = openSnapshot(snap.blob, [epochKey]);
    expect(new TextDecoder().decode(opened.data)).toBe('{"nodes":[]}');
  });
});
