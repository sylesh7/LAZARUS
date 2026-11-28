import { describe, expect, it } from "vitest";
import { leaseOf, mayRequest, rankOf, shouldFence, type HbObs, type LeaseAgent } from "../src/lease.js";

const H = (n: number) => (`0x${String(n).repeat(40)}` as `0x${string}`);
const CK = ("0x" + "aa".repeat(32)) as `0x${string}`;
const agent: LeaseAgent = { epoch: 2n, holder: H(1), hosts: [H(1), H(2), H(3), H(4), H(5)], leaseBlocks: 15n, graceBlocks: 6n, epochStartBlock: 1000n };
const hb = (o: Partial<HbObs>): HbObs => ({ epoch: 2n, seq: 1n, host: H(1), leaseUntil: 1015n, checkpoint: CK, height: 1001n, verified: true, ...o });

describe("leaseOf", () => {
  it("starts with epochStart + L", () => {
    const v = leaseOf(agent, [], undefined, 1010n);
    expect(v.leaseUntil).toBe(1015n);
    expect(v.alive).toBe(true);
    expect(leaseOf(agent, [], undefined, 1016n).dead).toBe(true);
  });
  it("extends with valid heartbeats", () => {
    const v = leaseOf(agent, [hb({ seq: 1n, height: 1005n, leaseUntil: 1020n }), hb({ seq: 2n, height: 1012n, leaseUntil: 1027n })], undefined, 1026n);
    expect(v.leaseUntil).toBe(1027n);
    expect(v.lastSeq).toBe(2n);
    expect(v.alive).toBe(true);
  });
  it("ignores: wrong epoch, wrong host, unverified, replayed seq, before epoch start, over-long claim, after expiry", () => {
    const list = [
      hb({ epoch: 1n, leaseUntil: 1100n }),
      hb({ host: H(2), leaseUntil: 1100n }),
      hb({ verified: false, leaseUntil: 1100n }),
      hb({ seq: 5n, height: 1005n, leaseUntil: 1018n }),
      hb({ seq: 5n, height: 1006n, leaseUntil: 1019n }), // replayed seq
      hb({ seq: 6n, height: 999n, leaseUntil: 1012n }), // before epoch start
      hb({ seq: 7n, height: 1010n, leaseUntil: 1030n }), // claims 20 > L
      hb({ seq: 8n, height: 1019n, leaseUntil: 1030n }), // lands after 1018 expiry
    ];
    const v = leaseOf(agent, list, undefined, 1019n);
    expect(v.leaseUntil).toBe(1018n);
    expect(v.dead).toBe(true);
    expect(v.counted).toBe(1);
  });
  it("PAUSE keeps it alive forever; RESUME restarts the clock", () => {
    expect(leaseOf(agent, [], { paused: true, height: 1005n }, 9999n).dead).toBe(false);
    const v = leaseOf(agent, [], { paused: false, height: 5000n }, 5010n);
    expect(v.leaseUntil).toBe(5015n);
    expect(v.alive).toBe(true);
  });
});

describe("ranks and requests", () => {
  it("ranks by list order after the holder", () => {
    expect(rankOf(agent, H(1))).toBe(0);
    expect(rankOf(agent, H(2))).toBe(1);
    expect(rankOf(agent, H(5))).toBe(4);
    expect(rankOf({ ...agent, holder: H(4) }, H(2))).toBe(3);
  });
  it("rank 1 may request right after expiry; rank 2 after one grace", () => {
    const v = leaseOf(agent, [], undefined, 1016n);
    expect(mayRequest(agent, v, H(2), 1016n)).toBe(true);
    expect(mayRequest(agent, v, H(3), 1016n)).toBe(false);
    expect(mayRequest(agent, v, H(3), 1022n)).toBe(true);
    expect(mayRequest(agent, v, H(1), 1030n)).toBe(false); // the dead holder never
  });
  it("skips a slashed host's rank", () => {
    const v = leaseOf(agent, [], undefined, 1016n);
    expect(mayRequest(agent, v, H(3), 1016n, new Set([H(2)]))).toBe(true);
    expect(mayRequest(agent, v, H(2), 1016n, new Set([H(2)]))).toBe(false);
  });
});

describe("self-fencing", () => {
  it("fences near expiry when its newer heartbeat has not landed; never while paused", () => {
    const v = leaseOf(agent, [hb({ seq: 1n, height: 1005n, leaseUntil: 1020n })], undefined, 1017n);
    expect(shouldFence(v, 1017n, 3n, 1030n)).toBe(true);
    expect(shouldFence(v, 1010n, 3n, 1030n)).toBe(false);
    expect(shouldFence(v, 1017n, 3n, 1020n)).toBe(false); // nothing newer in flight
    expect(shouldFence({ ...v, paused: true }, 1019n, 3n, 1030n)).toBe(false);
  });
});
