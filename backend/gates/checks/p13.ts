import { keccak256, toBytes } from "viem";
import { account } from "@lazarus/core/env";
import { encodePost } from "@lazarus/core/codec";
import { InboxFeed } from "@lazarus/core/feed";
import { postBytes } from "@lazarus/core/wallet";
import { evidence } from "@lazarus/core/log";
import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p13-mirror-unit", title: "offline qledger replay", kind: "unit", files: ["packages/core/test/mirror.test.ts"] },
  {
    id: "p13-post-and-read",
    title: "post a LAZARUS INCIDENT post and read it back decoded, in order",
    kind: "paid",
    run: async (ctx) => {
      const op = await account("OPERATOR");
      const agentId = keccak256(toBytes("p13-hello"));
      const data = encodePost("INCIDENT", { agentId, epoch: 0n, reportHash: agentId, uri: "lazarus://hello" });
      const r = await postBytes(op, data);
      evidence("post-hello", r.transactionHash, { gasUsed: String(r.gasUsed), bytes: data.length });
      ctx.log(`posted ${data.length} bytes, gas used ${r.gasUsed} / wanted ${r.gasWanted}`);
      const feed = new InboxFeed(undefined, "gate");
      for (let i = 0; i < 20; i++) {
        await feed.sync();
        const hit = feed.postsOf(agentId).find((e) => e.post?.kind === "INCIDENT");
        if (hit) return { txHash: r.transactionHash, seq: hit.seq.toString(), gasUsed: String(r.gasUsed) };
        await new Promise((res) => setTimeout(res, 3000));
      }
      throw new Error("post not found in the feed after 60 s");
    },
    verify: async (_ctx, saved) => {
      const feed = new InboxFeed(undefined, "gate");
      await feed.sync();
      const e = feed.entries.find((x) => x.seq === BigInt(saved.seq as string));
      if (!e || e.post?.kind !== "INCIDENT") throw new Error("saved post no longer decodes at its sequence");
    },
  },
];
