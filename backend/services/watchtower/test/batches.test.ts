import { describe, expect, it } from "vitest";
import { BATCH_STATUSES, decodeQledgerFraudProof, fraudProof, isBatchFinal } from "@qorechain/rdk";
import { gasFloorFor, worthChallenging } from "../src/batches.js";

describe("the challenge gate", () => {
  it("challenges a submitted batch and nothing else", () => {
    // Covers the whole SDK enum, so a new status shows up here rather than as a
    // forfeited challenge bond on chain.
    const challengeable = BATCH_STATUSES.filter(worthChallenging);
    expect(challengeable).toEqual(["submitted"]);
  });

  it("never challenges a terminal batch", () => {
    for (const s of BATCH_STATUSES) if (isBatchFinal(s)) expect(worthChallenging(s)).toBe(false);
  });

  it("never re-challenges one already challenged", () => {
    expect(worthChallenging("challenged")).toBe(false);
  });
});

describe("the fraud-proof encoding (D19)", () => {
  // Batch 2 of lazarus-1 was challenged twice and lost both times before this
  // was understood: detection was always right, the ENCODING was wrong. The RDK
  // exports two fraud-proof formats and the obviously-named helper
  // (`fraudProofForBatch`, built on `fraudProof`) returns the one a qledger-v1
  // rollup's verifier rejects. These tests make that incompatibility explicit
  // so the convenient-looking helper is never swapped back in.
  const generic = fraudProof(new Uint8Array(32).fill(1), new Uint8Array(32).fill(2));

  it("the generic proof is exactly the two roots and nothing more", () => {
    expect(generic.length).toBe(64);
  });

  it("a qledger verifier REJECTS the generic proof — this is the bug that cost two challenges", () => {
    // The chain answered `qledger: malformed fraud proof: invalid proof`;
    // the SDK's own decoder says the same thing offline, for free.
    expect(() => decodeQledgerFraudProof(generic)).toThrow(/malformed fraud proof/);
  });

  it("a qledger proof cannot possibly fit in the generic proof's size", () => {
    // magic(4) + ver(1) + accFrom(32) + n(2) + m(2) = 41 bytes before a single
    // entry, so 64 bytes can never carry a batch's entries and witnesses.
    expect(generic.length).toBeLessThan(41 + 64 * 10);
  });
});

describe("challenge gas (D20)", () => {
  // The fixed `challenge: 1_500_000` did not even cover txSize for batch 2's
  // 188 KB proof (`out of gas … gasUsed: 1977264`). Gas must scale with the
  // proof, because the proof scales with the batch.
  it("scales with proof size, not a constant", () => {
    expect(gasFloorFor(188_038)).toBeGreaterThan(1_977_264);
    expect(gasFloorFor(400_000)).toBeGreaterThan(gasFloorFor(188_038));
  });

  it("covers the real measured cost of the batch-2 challenge", () => {
    // Simulation reported 2,766,147 for that exact proof.
    expect(gasFloorFor(188_038)).toBeGreaterThan(2_766_147);
  });

  it("stays above Cosmos txSize gas alone (10/byte) for any proof", () => {
    for (const n of [41, 1_000, 188_038, 400_000]) expect(gasFloorFor(n)).toBeGreaterThan(n * 10);
  });
});
