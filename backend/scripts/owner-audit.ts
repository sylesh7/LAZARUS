/**
 * `pnpm owner:audit [agentId]` — decrypt the agent's latest checkpoint AS THE
 * OWNER and print it. The owner is a MEMKEY recipient, so it can verify what
 * the agent remembers without trusting any host's word for it. This is how you
 * find the node to rewind: look for `flags: ["suspicious"]`.
 */
import type { Hex } from "viem";
import { listAgents } from "@lazarus/core/genesis";
import { InboxFeed } from "@lazarus/core/feed";
import { findMemKey, openCheckpointBlob } from "@lazarus/core/vault";
import { sealKeysOf } from "@lazarus/core/seal";
import { loadPeers } from "@lazarus/core/peers";

const agentId = (process.argv.slice(2).find((a) => a.startsWith("0x")) ?? listAgents().at(-1)?.agentId) as Hex | undefined;
if (!agentId) throw new Error("no agent recorded; pass an agentId");
const feed = new InboxFeed(undefined, "audit");
await feed.sync();
const ck = feed.postsOf(agentId).filter((e) => e.post?.kind === "CHECKPOINT").at(-1);
if (!ck) throw new Error("no checkpoint");
const b = ck.post!.body;
const peers = Object.values(loadPeers());
let blob: Uint8Array | undefined;
for (const p of peers) {
  const r = await fetch(`${p.url}/blobs/${b.blobCommit}`, { headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN! } }).catch(() => undefined);
  if (r?.ok) {
    blob = new Uint8Array(await r.arrayBuffer());
    break;
  }
}
if (!blob) throw new Error(`blob ${b.blobCommit} unavailable: is any host running? (pnpm hosts:local)`);
const ek = findMemKey(feed, agentId, b.memEpoch, sealKeysOf("OWNER"));
if (!ek) throw new Error(`owner cannot open memory epoch ${b.memEpoch}`);
const snap = openCheckpointBlob<any>(blob, ek);
console.log(
  JSON.stringify(
    {
      agentId,
      epoch: String(b.epoch),
      memEpoch: String(b.memEpoch),
      step: snap.runtime.step,
      done: snap.runtime.done,
      skip: snap.runtime.task.skip ?? [],
      nodes: snap.runtime.nodes.map((n: any) => ({
        id: n.id,
        kind: n.kind,
        parents: n.parents,
        flags: n.flags ?? [],
        mem: n.mem,
        preview: n.content.slice(0, 60),
      })),
    },
    null,
    2,
  ),
);
