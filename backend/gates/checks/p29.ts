import { ACTION, decForget } from "@lazarus/core/codec";
import { listAgents } from "@lazarus/core/genesis";
import { InboxFeed } from "@lazarus/core/feed";
import { loadPeers } from "@lazarus/core/peers";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p29-blob-remove",
    title: "BlobStore.remove shreds a blob, tolerates a repeat, and refuses a path",
    kind: "unit",
    files: ["services/host/test/blobs.test.ts"],
  },
  {
    id: "p29-forget-live",
    title: "after FORGET(mem), no reachable host serves any blob of that memory epoch, and new checkpoints use a new one",
    kind: "read",
    run: async (ctx) => {
      const feed = new InboxFeed(undefined, "gate");
      await feed.sync();

      // Whichever agent was actually forgotten, not just the newest one.
      let subject: { name: string; agentId: string } | undefined;
      let mem: bigint | undefined;
      for (const a of [...listAgents()].reverse()) {
        const f = feed
          .postsOf(a.agentId as `0x${string}`)
          .filter((e) => e.post?.kind === "OWNER_ACTION" && Number(e.post.body.action) === ACTION.FORGET);
        if (f.length) {
          subject = a;
          mem = decForget(f.at(-1)!.post!.body.params);
          break;
        }
      }
      if (!subject || mem === undefined) throw new Error("no FORGET yet: pnpm owner:action --action forget --mem <n>");

      const posts = feed.postsOf(subject.agentId as `0x${string}`).filter((e) => e.post?.kind === "CHECKPOINT");
      const commits = posts.filter((e) => e.post!.body.memEpoch === mem).map((e) => e.post!.body.blobCommit as string);
      const peers = Object.values(loadPeers());
      let reachable = 0;
      for (const p of peers) {
        const alive = await fetch(`${p.url}/status`, { headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN! }, signal: AbortSignal.timeout(3_000) })
          .then((r) => r.ok)
          .catch(() => false);
        if (!alive) continue;
        reachable++;
        for (const c of commits) {
          const r = await fetch(`${p.url}/blobs/${c}`, { headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN! } }).catch(() => undefined);
          if (r?.ok) throw new Error(`${p.url} still serves ${c} (memory epoch ${mem})`);
        }
      }
      if (!reachable) throw new Error("no host is reachable, so nothing was checked — start the hosts and re-run");

      // Shredding alone is not Forget: the agent must have moved to a NEW
      // memory epoch, or the next checkpoint would be unreadable (or worse,
      // readable under the key we just forgot).
      const after = posts.at(-1);
      if (!after) throw new Error("no checkpoint at all");
      if (after.post!.body.memEpoch <= mem) throw new Error(`latest checkpoint is still on memory epoch ${after.post!.body.memEpoch}`);
      ctx.log(`memory epoch ${mem}: ${commits.length} blobs gone from ${reachable} reachable hosts; now on epoch ${after.post!.body.memEpoch}`);
    },
  },
];
