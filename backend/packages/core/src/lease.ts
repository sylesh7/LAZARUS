import type { Address, Hex } from "viem";

export interface LeaseAgent {
  epoch: bigint;
  holder: Address;
  hosts: Address[];
  leaseBlocks: bigint;
  graceBlocks: bigint;
  epochStartBlock: bigint;
}

export interface HbObs {
  epoch: bigint;
  seq: bigint;
  host: Address;
  leaseUntil: bigint;
  checkpoint: Hex;
  height: bigint; // inclusion height of the post
  verified: boolean; // ML-DSA-87 signature checked against the host's chain key
}

export interface PauseObs {
  paused: boolean;
  height: bigint; // inclusion height of the latest PAUSE/RESUME owner action
}

export interface LeaseView {
  leaseUntil: bigint;
  alive: boolean;
  dead: boolean;
  paused: boolean;
  lastSeq: bigint;
  lastCheckpoint: Hex | undefined;
  counted: number;
}

const ZERO = ("0x" + "00".repeat(32)) as Hex;
const lc = (a: string) => a.toLowerCase();

/** ICD §6.5 rules 1–3 (+ pause). Heartbeats must be in inbox order. */
export function leaseOf(agent: LeaseAgent, hbs: HbObs[], pause: PauseObs | undefined, tip: bigint): LeaseView {
  let leaseUntil = agent.epochStartBlock + agent.leaseBlocks;
  let lastSeq = 0n;
  let lastCheckpoint: Hex | undefined;
  let counted = 0;
  for (const h of hbs) {
    if (h.epoch !== agent.epoch) continue;
    if (lc(h.host) !== lc(agent.holder)) continue;
    if (!h.verified) continue;
    if (h.seq <= lastSeq) continue;
    if (h.height < agent.epochStartBlock) continue;
    if (h.height > leaseUntil) continue; // landed after expiry: never revives a dead lease
    if (h.leaseUntil > h.height + agent.leaseBlocks) continue; // over-long claim: ignored (rule 1)
    if (h.leaseUntil > leaseUntil) leaseUntil = h.leaseUntil;
    lastSeq = h.seq;
    lastCheckpoint = h.checkpoint === ZERO ? lastCheckpoint : h.checkpoint;
    counted++;
  }
  const paused = pause?.paused === true;
  if (pause && !pause.paused) {
    // a RESUME restarts the clock from its inclusion
    const fromResume = pause.height + agent.leaseBlocks;
    if (fromResume > leaseUntil) leaseUntil = fromResume;
  }
  const dead = !paused && tip > leaseUntil;
  return { leaseUntil, alive: !dead, dead, paused, lastSeq, lastCheckpoint, counted };
}

/** 0 for the holder, 1 for the next host in list order, … (rule 4). */
export function rankOf(agent: LeaseAgent, host: Address): number {
  const hosts = agent.hosts.map(lc);
  const i = hosts.indexOf(lc(host));
  const h = hosts.indexOf(lc(agent.holder));
  if (i < 0 || h < 0) return -1;
  const n = hosts.length;
  return (i - h + n) % n;
}

/** Rule 4: may `host` request the takeover now? */
export function mayRequest(agent: LeaseAgent, view: LeaseView, host: Address, tip: bigint, slashed: Set<string> = new Set()): boolean {
  if (!view.dead) return false;
  if (slashed.has(lc(host))) return false;
  const r = rankOf(agent, host);
  if (r <= 0) return false;
  // skip ranks held by slashed hosts: count only eligible hosts ahead of me
  let eligibleAhead = 0;
  for (const h of agent.hosts) {
    const rh = rankOf(agent, h);
    if (rh > 0 && rh < r && !slashed.has(lc(h))) eligibleAhead++;
  }
  return tip > view.leaseUntil + BigInt(eligibleAhead) * agent.graceBlocks;
}

/** Rule 7: should the holder stop its runtime now? */
export function shouldFence(view: LeaseView, tip: bigint, margin: bigint, myLatestPostedLeaseUntil: bigint): boolean {
  if (view.paused) return false;
  if (view.dead) return true;
  const nearExpiry = tip + margin >= view.leaseUntil;
  const newerNotLanded = myLatestPostedLeaseUntil > view.leaseUntil;
  return nearExpiry && newerNotLanded;
}
