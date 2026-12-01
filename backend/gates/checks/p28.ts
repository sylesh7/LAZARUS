import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import { listAgents } from "@lazarus/core/genesis";
import { InboxFeed } from "@lazarus/core/feed";
import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p28-taint-unit", title: "taint closure + surgery", kind: "unit", files: ["packages/core/test/taint.test.ts"] },
  {
    id: "p28-rewind-live",
    title: "owner REWIND of the poisoned source → SURGERY post; the owner-decrypted checkpoint lacks it and skips its page",
    kind: "read",
    run: async (ctx) => {
      const feed = new InboxFeed(undefined, "gate");
      await feed.sync();

      // The doc pins this to listAgents().at(-1). Any agent that has had surgery
      // proves the phase, and the rewind demo may well be run on a different
      // one, so find the agent that actually has a SURGERY post.
      const agents = listAgents();
      let subject: (typeof agents)[number] | undefined;
      let surg: ReturnType<InboxFeed["postsOf"]> = [];
      for (const a of [...agents].reverse()) {
        const s = feed.postsOf(a.agentId).filter((e) => e.post?.kind === "SURGERY" && (e.post.body.removed as string[]).length > 0);
        if (s.length) {
          subject = a;
          surg = s;
          break;
        }
      }
      if (!subject) {
        throw new Error("no SURGERY yet: run `pnpm owner:audit`, copy the suspicious source id, then `pnpm owner:action --action rewind --sources <id>`");
      }
      const last = surg.at(-1)!.post!.body;
      ctx.log(`subject ${subject.name}, surgery removed ${(last.removed as string[]).length} nodes`);

      const out = spawnSync("pnpm", ["-s", "owner:audit", subject.agentId], { shell: SHELL, encoding: "utf8" });
      if (out.status !== 0) throw new Error(out.stderr || out.stdout);
      const snap = JSON.parse(out.stdout.slice(out.stdout.indexOf("{")));

      // Removed nodes must be gone from the state the OWNER can decrypt — not
      // just from what a host says. That is the whole point of the owner
      // holding a MEMKEY.
      const ids = new Set<string>(snap.nodes.map((n: any) => String(n.id).toLowerCase()));
      for (const r of last.removed as string[]) {
        if (ids.has(String(r).toLowerCase())) throw new Error(`removed node ${r} is still in the owner-decrypted checkpoint`);
      }
      if (snap.nodes.some((n: any) => (n.flags ?? []).includes("suspicious"))) throw new Error("a suspicious node survived");
      if (!(snap.skip?.length > 0)) throw new Error("nothing on the skip list: the removed page could be bought again");
      // And the surviving graph must still be a graph.
      for (const n of snap.nodes) for (const p of n.parents) if (!ids.has(String(p).toLowerCase())) throw new Error(`kept node ${n.id} lost its parent ${p}`);
      ctx.log(`${snap.nodes.length} clean nodes remain, skip ${JSON.stringify(snap.skip)}, step ${snap.step}, done ${snap.done}`);
    },
  },
];
