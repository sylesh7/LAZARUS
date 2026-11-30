import type { Address, Hex } from "viem";
import { domain, getAgent, ownerPubkeyOf, read, type AgentView } from "./control.js";
import { dHb, dOa, ACTION } from "./codec.js";
import { verifyByChainKey, verifyDigest } from "./pq.js";
import { leaseOf, type HbObs, type LeaseView, type PauseObs } from "./lease.js";
import type { FeedEntry, InboxFeed } from "./feed.js";
import { bytes } from "./bytes.js";

export interface AgentObservation {
  agentId: Hex;
  view: AgentView;
  lease: LeaseView;
  hbs: (HbObs & { entry: FeedEntry })[];
  ownerActions: { entry: FeedEntry; action: number; nonce: bigint; params: Hex; digest: Hex; valid: boolean }[];
  slashed: Set<string>;
  tip: bigint;
}

/** Signature verification is cached per post (entries never change). */
const verified = new Map<string, boolean>();

/**
 * D14: observe() ran ~7 chain reads per agent per tick — `slashed` for every
 * host plus `ownerPubkey` — all through the 140 ms rate limiter. With a 2 s
 * tick and two agents that is most of a second of pure latency, and against
 * the `demo` profile (lease 15 blocks ≈ 20 s) the holder could not beat often
 * enough: heartbeats landed 17 s apart and it spent much of its life FENCED.
 *
 * Both values are near-static. `ownerPubkey` is immutable once registered, so
 * it is cached forever; `slashed` only flips on an equivocation report, so a
 * short TTL is safe — and a stale `false` is harmless because the contract
 * itself re-checks on every takeover.
 */
const ownerPkCache = new Map<string, Uint8Array>();
const slashedCache = new Map<string, { set: Set<string>; at: number }>();
const SLASHED_TTL_MS = Number(process.env.LZ_SLASHED_TTL_MS ?? 20_000);

export async function observe(feed: InboxFeed, agentId: Hex, tip: bigint): Promise<AgentObservation> {
  const view = await getAgent(agentId);
  if (!view.exists) throw new Error(`agent ${agentId} not registered`);
  const D = domain();
  const posts = feed.postsOf(agentId);

  const hbs: AgentObservation["hbs"] = [];
  for (const e of posts) {
    if (e.post?.kind !== "HEARTBEAT") continue;
    const b = e.post.body;
    const key = `${e.seq}`;
    let ok = verified.get(key);
    if (ok === undefined) {
      // D35: only the CURRENT epoch's heartbeats are worth verifying. Both
      // consumers of `hbs` discard the rest before they ever look at
      // `verified` — `leaseOf` opens with `if (h.epoch !== agent.epoch)
      // continue`, and the API's `lastHeartbeat` filters the same way — so a
      // signature checked for a past epoch is pure waste.
      //
      // It was not cheap waste. This verified EVERY heartbeat in the agent's
      // history on a cold start: thousands of ML-DSA-87 verifications,
      // single-threaded, blocking the event loop. /v1/agents did it for every
      // agent and never finished inside 60s, so no page in the console could
      // load and no cache could help, because the first computation had to
      // succeed before there was anything to cache.
      //
      // A past-epoch heartbeat is marked unverified rather than dropped, so
      // `hbs` keeps its shape for anything that counts entries. Nothing treats
      // that flag as proof of invalidity: every reader filters by epoch first.
      if (b.epoch !== view.epoch) {
        ok = false;
      } else {
        const d = dHb(D, { agentId, epoch: b.epoch, seq: b.seq, host: b.host, leaseUntil: b.leaseUntil, checkpoint: b.checkpoint });
        ok = await verifyByChainKey(b.host, d, b.sig).catch(() => false);
        verified.set(key, ok);
      }
    }
    hbs.push({ epoch: b.epoch, seq: b.seq, host: b.host, leaseUntil: b.leaseUntil, checkpoint: b.checkpoint, height: e.height, verified: ok, entry: e });
  }

  let ownerPk = ownerPkCache.get(agentId);
  if (!ownerPk) {
    ownerPk = bytes(await ownerPubkeyOf(agentId));
    ownerPkCache.set(agentId, ownerPk);
  }
  const ownerActions: AgentObservation["ownerActions"] = [];
  let lastNonce = 0n;
  let pause: PauseObs | undefined;
  for (const e of posts) {
    if (e.post?.kind !== "OWNER_ACTION") continue;
    const b = e.post.body;
    const digest = dOa(D, { agentId, action: Number(b.action), nonce: b.nonce, params: b.params });
    const key = `oa:${e.seq}`;
    let ok = verified.get(key);
    if (ok === undefined) {
      ok = verifyDigest(ownerPk, digest, b.ownerSig);
      verified.set(key, ok);
    }
    const valid = ok && b.nonce > lastNonce;
    if (valid) {
      lastNonce = b.nonce;
      if (Number(b.action) === ACTION.PAUSE) pause = { paused: true, height: e.height };
      if (Number(b.action) === ACTION.RESUME) pause = { paused: false, height: e.height };
    }
    ownerActions.push({ entry: e, action: Number(b.action), nonce: b.nonce, params: b.params, digest, valid });
  }

  const hit = slashedCache.get(agentId);
  let slashed: Set<string>;
  if (hit && Date.now() - hit.at < SLASHED_TTL_MS) {
    slashed = hit.set;
  } else {
    slashed = new Set<string>();
    for (const h of view.hosts) if (await read<boolean>("slashed", [agentId, h])) slashed.add(h.toLowerCase());
    slashedCache.set(agentId, { set: slashed, at: Date.now() });
  }

  return { agentId, view, lease: leaseOf(view, hbs, pause, tip), hbs, ownerActions, slashed, tip };
}

export const isHolder = (o: AgentObservation, me: Address) => o.view.holder.toLowerCase() === me.toLowerCase();
