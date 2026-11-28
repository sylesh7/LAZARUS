import { describe, expect, it } from "vitest";
import { BATCH_STATUSES, isBatchFinal } from "@qorechain/rdk";
import { worthChallenging } from "../src/batches.js";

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
