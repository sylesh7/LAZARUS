import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { evmToQor } from "@qorechain/sdk";
import { HOST_ROLES, account, stateDir } from "@lazarus/core/env";
import { listAgents } from "@lazarus/core/genesis";
import { domain, getAgent } from "@lazarus/core/control";
import { InboxFeed } from "@lazarus/core/feed";
import { loadPeers } from "@lazarus/core/peers";
import { dRc } from "@lazarus/core/codec";
import { verifyByChainKey } from "@lazarus/core/pq";
import { makeRest } from "@lazarus/core/rest";
import type { Check } from "../types.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const checks: Check[] = [
  {
    id: "p25-graph-restore",
    title: "a provenance graph restores from checkpoint order (D17 regression)",
    kind: "unit",
    files: ["packages/core/test/memory.test.ts"],
  },
  {
    id: "p25-resurrection",
    title: "kill the holder mid-task → quorum takeover on chain → certificate → new holder resumes from the checkpoint",
    kind: "paid",
    run: async (ctx) => {
      /**
       * Prefer an agent that is genuinely MID-TASK: the point of this phase is
       * that a kill in the middle of the work is survivable, and a finished
       * agent only proves the state was carried over, not that it resumed.
       * Falls back to the newest agent when every one of them is done.
       */
      const all = listAgents();
      if (!all.length) throw new Error("no agent");
      const feed0 = new InboxFeed(undefined, "gate");
      await feed0.sync();
      const midTask = all.filter((a) => {
        const posts = feed0.postsOf(a.agentId);
        const gen = posts.find((e) => e.post?.kind === "GENESIS");
        if (!gen) return false;
        const pages = (JSON.parse(gen.post!.body.task) as { pages: number[] }).pages.length;
        const step = Number(posts.filter((e) => e.post?.kind === "CHECKPOINT").at(-1)?.post?.body.taskStep ?? 0);
        return step <= pages; // step > pages means the report is written and the task is done
      });
      const agent = midTask.at(-1) ?? all.at(-1)!;
      ctx.log(`subject: ${agent.name} (${agent.profile})${midTask.length ? " — mid-task" : " — no mid-task agent, using the newest"}`);
      const before = await getAgent(agent.agentId);
      let holderRole: string | undefined;
      for (const r of HOST_ROLES) if ((await account(r)).evm.toLowerCase() === before.holder) holderRole = r;
      if (!holderRole) throw new Error("holder is not one of our roles");
      const peers = loadPeers();
      const feed = feed0;
      const lastStep = Number(
        feed.postsOf(agent.agentId).filter((e) => e.post?.kind === "CHECKPOINT").at(-1)?.post?.body.taskStep ?? 0,
      );
      const rest = makeRest();
      const killHeight = await rest.getLatestHeight();
      const t0 = Date.now();
      const res = await fetch(`${peers[holderRole as keyof typeof peers].url}/admin/die`, {
        method: "POST",
        headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN! },
      });
      if (!res.ok) throw new Error(`die refused (${res.status}); start hosts with LZ_ALLOW_DIE=1`);
      ctx.log(`killed ${holderRole} at height ${killHeight}, epoch ${before.epoch}, last checkpoint step ${lastStep}`);

      let after = before;
      for (let i = 0; i < 120 && after.epoch === before.epoch; i++) {
        await sleep(3000);
        after = await getAgent(agent.agentId);
      }
      if (after.epoch !== before.epoch + 1n) throw new Error("no takeover within 6 minutes");
      const tTakeover = (Date.now() - t0) / 1000;
      ctx.log(`epoch ${after.epoch}: new holder ${after.holder} after ${tTakeover.toFixed(1)} s`);
      if (after.holder === before.holder) throw new Error("holder did not change");
      if (after.wallet === before.wallet) throw new Error("wallet did not rotate");

      // certificate + new heartbeat + resumed checkpoint
      let cert: any, hb: any, ck: any;
      for (let i = 0; i < 60 && !(cert && hb && ck); i++) {
        await feed.sync();
        const posts = feed.postsOf(agent.agentId);
        cert = posts.find((e) => e.post?.kind === "RESURRECTION" && e.post.body.newEpoch === after.epoch);
        hb = posts.find((e) => e.post?.kind === "HEARTBEAT" && e.post.body.epoch === after.epoch && e.poster === evmToQor(after.holder));
        ck = posts.find((e) => e.post?.kind === "CHECKPOINT" && e.post.body.epoch === after.epoch && e.poster === evmToQor(after.holder));
        if (!(cert && hb && ck)) await sleep(3000);
      }
      if (!cert) throw new Error("no RESURRECTION certificate");
      const b = cert.post.body;
      const certOk = await verifyByChainKey(b.newHost, dRc(domain(), b), b.sig);
      if (!certOk) throw new Error("certificate signature invalid");
      if (!hb) throw new Error("new holder never heartbeated");
      if (!ck) throw new Error("new holder never checkpointed (task resumed?)");
      if (Number(ck.post.body.taskStep) < lastStep) throw new Error("resumed from an older step than the last checkpoint");
      const tResume = (Date.now() - t0) / 1000;
      ctx.log(`certificate ✓, first heartbeat ✓, resumed checkpoint at step ${ck.post.body.taskStep} after ${tResume.toFixed(1)} s`);
      appendFileSync(
        join(stateDir("metrics"), "resurrection-timing.ndjson"),
        JSON.stringify({ t: new Date().toISOString(), agentId: agent.agentId, tTakeoverSec: tTakeover, tResumeSec: tResume }) + "\n",
      );
      return {
        agentId: agent.agentId,
        killed: holderRole,
        killHeight,
        oldEpoch: before.epoch.toString(),
        newEpoch: after.epoch.toString(),
        newHolder: after.holder,
        oldWallet: before.wallet,
        newWallet: after.wallet,
        resumedAtStep: Number(ck.post.body.taskStep),
        tTakeoverSec: tTakeover,
        tResumeSec: tResume,
      };
    },
    verify: async (_ctx, saved) => {
      const v = await getAgent(saved.agentId as `0x${string}`);
      if (v.epoch < BigInt(saved.newEpoch as string)) throw new Error("epoch went backwards?!");
    },
  },
];
