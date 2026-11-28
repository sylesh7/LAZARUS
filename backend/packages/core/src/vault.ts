import type { Hex } from "viem";
import { decodeEventLog } from "viem";
import { open as sealOpen, seal, type EpochKey, type SealKeyPair } from "@qorechain/qoreseal";
import { NET } from "./env.js";
import { encodePost, postId } from "./codec.js";
import { openMemKey, openSnapshot, sealMemKey, sealSnapshot } from "./seal.js";
import { bytes, hex, isZeroHex, randomBytes } from "./bytes.js";
import { CONTROL_ABI, controlAddress } from "./control.js";
import { publicClient } from "./evm.js";
import type { FeedEntry, InboxFeed } from "./feed.js";

export interface Snapshot<R = unknown> {
  v: 1;
  agentId: Hex;
  epoch: string;
  memEpoch: string;
  runtime: R;
}

export const newMemKey = (memEpoch: bigint): EpochKey => ({ epoch: memEpoch, key: randomBytes(32) });

/** MEMKEY posts sealing `ek` to every recipient, 3 recipients per post (6 KiB limit). */
export function memKeyPosts(agentId: Hex, ek: EpochKey, recipientKems: Uint8Array[]): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let i = 0; i < recipientKems.length; i += 3) {
    const env = sealMemKey(agentId, ek, recipientKems.slice(i, i + 3));
    out.push(encodePost("MEMKEY", { agentId, memEpoch: ek.epoch, envelope: env }));
  }
  return out;
}

export function maxMemEpoch(feed: InboxFeed, agentId: Hex): bigint {
  let m = 0n;
  for (const e of feed.postsOf(agentId)) if (e.post?.kind === "MEMKEY" && e.post.body.memEpoch > m) m = e.post.body.memEpoch;
  return m;
}

/** Find and open the memory key of `memEpoch` that was sealed to `keys`. */
export function findMemKey(feed: InboxFeed, agentId: Hex, memEpoch: bigint, keys: SealKeyPair): EpochKey | undefined {
  for (const e of feed.postsOf(agentId)) {
    if (e.post?.kind !== "MEMKEY" || e.post.body.memEpoch !== memEpoch) continue;
    try {
      return openMemKey(agentId, bytes(e.post.body.envelope), keys);
    } catch {
      // not one of this post's recipients: try the next post
    }
  }
  return undefined;
}

export function sealCheckpoint<R>(a: { agentId: Hex; epoch: bigint; seq: bigint; prev: Hex; ek: EpochKey; runtime: R; graphRoot: Hex; taskStep: number; nodeCount: number }) {
  const snap: Snapshot<R> = { v: 1, agentId: a.agentId, epoch: a.epoch.toString(), memEpoch: a.ek.epoch.toString(), runtime: a.runtime };
  const sealed = sealSnapshot(a.agentId, a.ek, a.seq, new TextEncoder().encode(JSON.stringify(snap)));
  const blobCommit = hex(sealed.ciphertextCommitment);
  const post = encodePost("CHECKPOINT", {
    agentId: a.agentId,
    epoch: a.epoch,
    seq: a.seq,
    prev: a.prev,
    blobCommit,
    graphRoot: a.graphRoot,
    memEpoch: a.ek.epoch,
    taskStep: a.taskStep,
    nodeCount: a.nodeCount,
  });
  return { blob: sealed.blob, blobCommit, post, id: postId(post) };
}

export function openCheckpointBlob<R>(blob: Uint8Array, ek: EpochKey): Snapshot<R> {
  const opened = openSnapshot(blob, [ek]);
  return JSON.parse(new TextDecoder().decode(opened.data)) as Snapshot<R>;
}

export interface CheckpointRef {
  entry: FeedEntry;
  id: Hex;
  body: Record<string, any>;
}

export function checkpointById(feed: InboxFeed, agentId: Hex, id: Hex): CheckpointRef | undefined {
  for (const e of feed.postsOf(agentId)) if (e.post?.kind === "CHECKPOINT" && postId(e.payload) === id.toLowerCase()) return { entry: e, id: postId(e.payload), body: e.post.body };
  return undefined;
}

/** Latest CHECKPOINT of `epoch` posted by `posterQor` (the holder of that epoch). */
export function latestCheckpoint(feed: InboxFeed, agentId: Hex, epoch: bigint, posterQor: string): CheckpointRef | undefined {
  let hit: CheckpointRef | undefined;
  for (const e of feed.postsOf(agentId)) {
    if (e.post?.kind === "CHECKPOINT" && e.post.body.epoch === epoch && e.poster === posterQor) hit = { entry: e, id: postId(e.payload), body: e.post.body };
  }
  return hit;
}

/** The checkpoint a takeover of epoch E must start from (approvers compute the same, ICD §6.5 rule 5). */
export function expectedCheckpoint(feed: InboxFeed, agentId: Hex, epoch: bigint, holderQor: string, contractCheckpoint: Hex): Hex {
  const own = latestCheckpoint(feed, agentId, epoch, holderQor);
  if (own) return own.id;
  return contractCheckpoint;
}

/** The whole wallet seed sealed to this host only (survives a holder restart within its epoch). */
export function sealSeedToSelf(agentId: Hex, epoch: bigint, seed: Uint8Array, myKem: Uint8Array): Uint8Array {
  return seal({ chainId: NET.chainId, purpose: `lazarus/seed/self/${agentId}/${epoch}`, recipients: [{ mlkemPublicKey: myKem }], plaintext: seed, mode: "mlkem" });
}

export function openSeedFromSelf(agentId: Hex, epoch: bigint, envelope: Uint8Array, keys: SealKeyPair): Uint8Array {
  return sealOpen({ chainId: NET.chainId, purpose: `lazarus/seed/self/${agentId}/${epoch}`, envelope, keys });
}

/** The GENESIS post of an agent whose registerTx really emitted AgentRegistered(agentId) on our contract. */
const genesisCache = new Map<string, Record<string, any>>();
export async function trustedGenesis(feed: InboxFeed, agentId: Hex): Promise<Record<string, any> | undefined> {
  const hit = genesisCache.get(agentId);
  if (hit) return hit;
  for (const e of feed.postsOf(agentId)) {
    if (e.post?.kind !== "GENESIS") continue;
    try {
      const rc = await publicClient.getTransactionReceipt({ hash: e.post.body.registerTx });
      for (const log of rc.logs) {
        if (log.address.toLowerCase() !== controlAddress().toLowerCase()) continue;
        const ev = decodeEventLog({ abi: CONTROL_ABI, data: log.data, topics: log.topics }) as any;
        if (ev.eventName === "AgentRegistered" && String(ev.args.agentId).toLowerCase() === agentId.toLowerCase()) {
          genesisCache.set(agentId, e.post.body);
          return e.post.body;
        }
      }
    } catch {
      // unreadable or foreign tx: not trusted
    }
  }
  return undefined;
}

export const ZERO32 = ("0x" + "00".repeat(32)) as Hex;
export const noCheckpoint = (id: Hex | undefined) => !id || isZeroHex(id);
