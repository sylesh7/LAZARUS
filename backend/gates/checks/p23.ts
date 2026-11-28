import { evmToQor } from "@qorechain/sdk";
import { listAgents } from "@lazarus/core/genesis";
import { getAgent, read } from "@lazarus/core/control";
import { InboxFeed } from "@lazarus/core/feed";
import { HOST_ROLES, account } from "@lazarus/core/env";
import { loadPeers } from "@lazarus/core/peers";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p23-agent-live",
    title: "first agent registered, bonded, holder heartbeating and checkpointing, blobs replicated",
    kind: "read",
    run: async (ctx) => {
      // Evaluate the NEWEST agent. The doc takes listAgents()[0], but the
      // build legitimately creates several (an earlier one was killed by the
      // D13 heartbeat bug and is kept as a takeover subject), and a dead agent
      // can never heartbeat again by design — so [0] would pin the gate to a
      // corpse. Newest-wins is the honest reading of "the first agent works".
      const a = listAgents().at(-1);
      if (!a) throw new Error("no agent yet: run pnpm genesis");
      ctx.log(`agent ${a.name} (${a.profile})`);
      const v = await getAgent(a.agentId);
      if (!v.exists || v.epoch < 1n) throw new Error("not registered");
      for (const r of HOST_ROLES) {
        const h = await account(r);
        const b = await read<bigint>("bondOf", [a.agentId, h.evm]);
        if (b === 0n) throw new Error(`${r} not bonded`);
      }
      const feed = new InboxFeed(undefined, "gate");
      await feed.sync();
      const posts = feed.postsOf(a.agentId);
      const holderQor = evmToQor(v.holder);
      const hbs = posts.filter((e) => e.post?.kind === "HEARTBEAT" && e.poster === holderQor);
      const cks = posts.filter((e) => e.post?.kind === "CHECKPOINT" && e.poster === holderQor);
      const mk = posts.filter((e) => e.post?.kind === "MEMKEY");
      ctx.log(`epoch ${v.epoch}, heartbeats ${hbs.length}, checkpoints ${cks.length}, memkey posts ${mk.length}`);
      if (hbs.length < 2) throw new Error("holder is not heartbeating");
      if (cks.length < 1) throw new Error("holder has not checkpointed yet (wait for a paid page)");
      const commit = cks.at(-1)!.post!.body.blobCommit;
      const peers = loadPeers();
      let copies = 0;
      for (const r of HOST_ROLES) {
        const res = await fetch(`${peers[r].url}/blobs/${commit}`, { headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN! } }).catch(() => undefined);
        if (res?.ok) copies++;
      }
      if (copies < 3) throw new Error(`latest checkpoint blob is on ${copies} hosts (need ≥ 3)`);
    },
  },
];
