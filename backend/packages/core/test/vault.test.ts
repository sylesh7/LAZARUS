import { describe, expect, it } from "vitest";
import { generateSealKeys } from "@qorechain/qoreseal";
import { createHash } from "node:crypto";
import { sealCheckpoint, openCheckpointBlob, newMemKey } from "../src/vault.js";
import { decodePost, MAX_POST } from "../src/codec.js";
import { sealMemKey, openMemKey } from "../src/seal.js";
import { hex } from "../src/bytes.js";

const ID = ("0x" + "ef".repeat(32)) as `0x${string}`;
const Z = ("0x" + "00".repeat(32)) as `0x${string}`;

describe("vault", () => {
  it("checkpoint: commitment == SHA3-256(blob); post is small; blob opens back to the snapshot", () => {
    const ek = newMemKey(1n);
    const runtime = { task: { title: "t", pages: [1] }, step: 1, nodes: [], done: false };
    const c = sealCheckpoint({ agentId: ID, epoch: 1n, seq: 1n, prev: Z, ek, runtime, graphRoot: Z, taskStep: 1, nodeCount: 0 });
    expect(c.blobCommit).toBe(hex(createHash("sha3-256").update(c.blob).digest()));
    expect(c.post.length).toBeLessThan(MAX_POST);
    const back = decodePost(c.post)!;
    expect(back.kind).toBe("CHECKPOINT");
    expect(back.body.blobCommit).toBe(c.blobCommit);
    expect(openCheckpointBlob<typeof runtime>(c.blob, ek).runtime).toEqual(runtime);
  });
  it("a memory key sealed to the owner + hosts opens for each, not for outsiders", () => {
    const rs = [generateSealKeys(), generateSealKeys(), generateSealKeys()];
    const ek = newMemKey(2n);
    const env = sealMemKey(ID, ek, rs.map((r) => r.mlkemPublicKey));
    for (const r of rs) expect(openMemKey(ID, env, r).key).toEqual(ek.key);
    expect(() => openMemKey(ID, env, generateSealKeys())).toThrow();
  });
});
