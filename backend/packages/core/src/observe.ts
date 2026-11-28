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
      const d = dHb(D, { agentId, epoch: b.epoch, seq: b.seq, host: b.host, leaseUntil: b.leaseUntil, checkpoint: b.checkpoint });
      ok = await verifyByChainKey(b.host, d, b.sig).catch(() => false);
      verified.set(key, ok);
    }
    hbs.push({ epoch: b.epoch, seq: b.seq, host: b.host, leaseUntil: b.leaseUntil, checkpoint: b.checkpoint, height: e.height, verified: ok, entry: e });
  }

  const ownerPk = bytes(await ownerPubkeyOf(agentId));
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

  const slashed = new Set<string>();
  for (const h of view.hosts) if (await read<boolean>("slashed", [agentId, h])) slashed.add(h.toLowerCase());

  return { agentId, view, lease: leaseOf(view, hbs, pause, tip), hbs, ownerActions, slashed, tip };
}

export const isHolder = (o: AgentObservation, me: Address) => o.view.holder.toLowerCase() === me.toLowerCase();
