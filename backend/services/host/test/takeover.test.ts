import { describe, expect, it } from "vitest";
import { generateSealKeys } from "@qorechain/qoreseal";
import { newWalletSeed, rebuildSeed, splitSeed, walletAccountId } from "@lazarus/core/shards";
import { openShare, sealShare } from "@lazarus/core/seal";
import { leaseOf, mayRequest, type LeaseAgent } from "@lazarus/core/lease";
import { attemptLive } from "../src/takeover.js";

const ID = ("0x" + "12".repeat(32)) as `0x${string}`;
const H = (n: number) => `0x${String(n).repeat(40)}` as `0x${string}`;

describe("takeover pieces", () => {
  it("deal → release → rebuild verifies against the committed wallet", async () => {
    const hosts = [1, 2, 3, 4, 5].map(() => generateSealKeys());
    const { seed, accountId } = newWalletSeed();
    const shares = await splitSeed(seed);
    const dealt = shares.map((s, i) =>
      sealShare({ agentId: ID, epoch: 3n, index: i + 1, phase: "deal", share: s, recipientKem: hosts[i].mlkemPublicKey }),
    );
    // candidate = host index 1; approvers = hosts 2 and 3 re-seal their shares to the candidate
    const mine = openShare({ agentId: ID, epoch: 3n, index: 2, phase: "deal", envelope: dealt[1], keys: hosts[1] });
    const released = [2, 3].map((i) => {
      const s = openShare({ agentId: ID, epoch: 3n, index: i + 1, phase: "deal", envelope: dealt[i], keys: hosts[i] });
      return sealShare({ agentId: ID, epoch: 4n, index: i + 1, phase: "release", share: s, recipientKem: hosts[1].mlkemPublicKey });
    });
    const got = released.map((env, k) =>
      openShare({ agentId: ID, epoch: 4n, index: [3, 4][k], phase: "release", envelope: env, keys: hosts[1] }),
    );
    const rebuilt = await rebuildSeed([mine, ...got], accountId);
    expect(walletAccountId(rebuilt)).toBe(accountId);
  });

  it("an approver judges the candidate at the request's inclusion height", () => {
    const agent: LeaseAgent = {
      epoch: 3n,
      holder: H(1),
      hosts: [H(1), H(2), H(3), H(4), H(5)],
      leaseBlocks: 15n,
      graceBlocks: 6n,
      epochStartBlock: 100n,
    };
    const v = leaseOf(agent, [], undefined, 200n);
    expect(mayRequest(agent, v, H(3), 116n)).toBe(false); // rank 2 too early
    expect(mayRequest(agent, v, H(3), 122n)).toBe(true);
  });
});

describe("stale takeover requests (D22)", () => {
  // A persisted feed holds every historical request. Approving a dead one costs
  // two on-chain posts AND renews `st.approved`, which blocks the live
  // candidate. HOST_C burned 12.0 -> 3.1 QOR replaying these, and the agent
  // could not be taken over at all while it happened.
  const T = 30n;

  it("a fresh request is live", () => {
    expect(attemptLive(1000n, 1000n, T)).toBe(true);
    expect(attemptLive(1000n, 990n, T)).toBe(true);
  });

  it("a request exactly at the deadline is still live", () => {
    // The candidate gives up on `tip - requestedAt > timeout`, strictly, so the
    // approver must use the same boundary or the two disagree by one block.
    expect(attemptLive(1030n, 1000n, T)).toBe(true);
  });

  it("a request past the deadline is dead and must not be paid for", () => {
    expect(attemptLive(1031n, 1000n, T)).toBe(false);
  });

  it("the overnight backlog is dead by thousands of blocks", () => {
    // researcher-3's wedge: requests from inbox seqs ~1706-1728, tip ~10928335.
    expect(attemptLive(10928335n, 10912840n, T)).toBe(false);
  });
});
