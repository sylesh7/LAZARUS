import { describe, expect, it } from "vitest";
import { generateSealKeys } from "@qorechain/qoreseal";
import { newWalletSeed, rebuildSeed, splitSeed, walletAccountId } from "@lazarus/core/shards";
import { openShare, sealShare } from "@lazarus/core/seal";
import { leaseOf, mayRequest, type LeaseAgent } from "@lazarus/core/lease";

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
