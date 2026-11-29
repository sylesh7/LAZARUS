import { randomUUID } from "node:crypto";
import type { FastifyBaseLogger, FastifyInstance } from "fastify";
import type { Hex } from "viem";
import { ROLLUP_ID } from "@lazarus/core/env";
import { getAgent } from "@lazarus/core/control";
import { listAgents } from "@lazarus/core/genesis";
import { makeRest } from "@lazarus/core/rest";
import type { FeedEntry, InboxFeed } from "@lazarus/core/feed";
import { roleOf } from "./roles.js";
import { listBatches } from "./read.js";
import { writeIncident } from "./reports.js";
import type { LzEvent, LzEventType } from "./types.js";
import { ORIGINS } from "./owner.js";

const subs = new Set<(e: LzEvent) => void>();
const history: LzEvent[] = [];

export function emit(type: LzEventType, say: string, data: Record<string, unknown>, agentId?: string) {
  const e: LzEvent = { id: randomUUID(), t: new Date().toISOString(), type, agentId, say, data };
  history.push(e);
  if (history.length > 500) history.shift();
  for (const s of subs) s(e);
}

/**
 * One sentence per chain event, written from the post's own fields. No LLM
 * anywhere near this: the narration a viewer hears must be derived from what
 * the chain says, so it cannot drift from the facts or be talked into saying
 * something that did not happen.
 */
async function narrate(e: FeedEntry): Promise<[LzEventType, string] | undefined> {
  const b = e.post!.body;
  const who = await roleOf(e.poster);
  switch (e.post!.kind) {
    case "HEARTBEAT":
      return ["heartbeat", `${who} renewed the lease to block ${b.leaseUntil}.`];
    case "CHECKPOINT":
      return ["checkpoint", `${who} saved an encrypted checkpoint at step ${b.taskStep} with ${b.nodeCount} memories.`];
    case "TAKEOVER_REQUEST":
      return ["takeover-requested", `${await roleOf(b.candidate)} saw the lease expire and asked to take over.`];
    case "APPROVAL":
      return ["approval", `${await roleOf(b.approver)} confirmed the death independently and released its key share.`];
    case "RESURRECTION":
      return ["resurrected", `The agent is back on ${await roleOf(b.newHost)}. Its wallet key was rotated and fresh shares were dealt.`];
    case "SURGERY":
      return [
        "surgery",
        (b.removed as string[]).length
          ? `Surgical Rewind removed ${(b.removed as string[]).length} poisoned memories and kept the rest.`
          : "The owner's instruction was applied.",
      ];
    case "OWNER_ACTION":
      return ["owner-action", `The owner approved action ${b.action} with Touch ID and a quantum-safe signature.`];
    case "GENESIS":
      return ["genesis", "A new agent was born. Its key was split into five sealed shares."];
    case "INCIDENT":
      return ["incident", "An incident report was filed."];
    default:
      return undefined;
  }
}

/**
 * Which posts are worth an incident report, and the facts it may use — strings
 * taken straight from the decoded post, nothing derived, nothing from a log.
 * Reports cost a post and an LLM call, so they are written for the three things
 * an owner would actually want explained, not for every heartbeat.
 */
async function report(e: FeedEntry): Promise<void> {
  if (process.env.LZ_REPORTS === "0") return;
  const b = e.post!.body;
  const agentId = b.agentId as Hex;
  const height = e.height.toString();
  if (e.post!.kind === "RESURRECTION") {
    const facts = {
      oldEpoch: String(b.oldEpoch ?? ""),
      newEpoch: String(b.newEpoch),
      oldHost: await roleOf(b.oldHost),
      newHost: await roleOf(b.newHost),
      takeoverTx: String(b.takeoverTx),
      fromCheckpoint: String(b.fromCheckpoint),
      oldWallet: String(b.oldWallet),
      newWallet: String(b.newWallet),
      height,
    };
    const { text, hash } = await writeIncident(agentId, BigInt(b.newEpoch), "resurrection", facts);
    emit("incident", text, { hash, of: "resurrection" }, agentId);
    return;
  }
  if (e.post!.kind === "SURGERY" && (b.removed as string[]).length > 0) {
    const facts = {
      epoch: String(b.epoch),
      removedCount: String((b.removed as string[]).length),
      fromCheckpoint: String(b.fromCheckpoint),
      newCheckpoint: String(b.newCheckpoint),
      height,
    };
    const { text, hash } = await writeIncident(agentId, BigInt(b.epoch), "surgery", facts);
    emit("incident", text, { hash, of: "surgery" }, agentId);
  }
}

export function startEvents(feed: InboxFeed, log: FastifyBaseLogger) {
  const epochs = new Map<string, bigint>();
  const dead = new Set<string>();
  const batchStatus = new Map<number, string>();
  // D26: the first sweep is HISTORY, not news. `feed.sync()` returns everything
  // it has not seen before, which on a cold feed (or after the D25 rebuild) is
  // the entire inbox. Narrating it would replay thousands of old posts into the
  // live stream, and `report()` would post an on-chain INCIDENT for every
  // historical resurrection — ~55 here, roughly 5.5 QOR and 55 LLM calls, for
  // things that happened yesterday. The batch sweep below already guarded this;
  // the post loop did not, and only escaped it because a persisted feed file
  // made the first `fresh` small. So the first pass is observed, not announced.
  let firstSweep = true;
  const loop = async () => {
    for (;;) {
      try {
        const fresh = await feed.sync();
        const ids = new Set(listAgents().map((a) => a.agentId.toLowerCase()));
        for (const e of fresh) {
          if (!e.post || !ids.has(String(e.post.body.agentId).toLowerCase())) continue;
          if (firstSweep) continue;
          const n = await narrate(e);
          if (n) emit(n[0], n[1], { seq: e.seq.toString(), height: e.height.toString(), kind: e.post.kind }, e.post.body.agentId);
          await report(e).catch((err: any) => log.warn({ err: String(err?.message ?? err) }, "incident report"));
        }
        if (firstSweep) log.info({ entries: fresh.length }, "events: first sweep observed, not narrated");
        const tip = BigInt(await makeRest().getLatestHeight());
        for (const a of listAgents()) {
          const v = await getAgent(a.agentId as Hex);
          const prev = epochs.get(a.agentId);
          if (prev !== undefined && v.epoch !== prev) {
            emit(
              "resurrected",
              `Epoch ${v.epoch} began under ${await roleOf(v.holder)}.`,
              { epoch: v.epoch.toString(), holder: v.holder },
              a.agentId,
            );
          }
          epochs.set(a.agentId, v.epoch);
          // Lease expiry, from the latest heartbeat in the feed (the contract
          // cannot see the inbox, so this is the same judgement the hosts make).
          const hb = feed
            .postsOf(a.agentId as Hex)
            .filter((x) => x.post?.kind === "HEARTBEAT" && x.post.body.epoch === v.epoch)
            .at(-1);
          const until = hb ? BigInt(hb.post!.body.leaseUntil) : v.epochStartBlock + v.leaseBlocks;
          const key = `${a.agentId}:${v.epoch}`;
          if (tip > until && !dead.has(key)) {
            dead.add(key);
            emit(
              "lease-expired",
              `${await roleOf(v.holder)} stopped renewing its lease at block ${until}. Backups are checking.`,
              { epoch: v.epoch.toString(), leaseUntil: until.toString(), tip: tip.toString() },
              a.agentId,
            );
          }
        }
        const batches = await listBatches(makeRest(), ROLLUP_ID, Math.max(0, batchStatus.size - 3));
        for (const b of batches) {
          if (batchStatus.get(b.batchIndex) === b.status) continue;
          const first = !batchStatus.has(b.batchIndex);
          batchStatus.set(b.batchIndex, b.status);
          // On the first sweep every batch is "new", which would narrate the
          // whole history as if it just happened. Record it, say nothing.
          if (first && !history.length) continue;
          emit(
            "batch",
            b.status === "rejected"
              ? `Batch ${b.batchIndex} was proven fraudulent and rejected; its submitter lost its bond.`
              : `Batch ${b.batchIndex} is ${b.status}.`,
            { index: b.batchIndex, status: b.status },
          );
        }
        firstSweep = false;
      } catch (err: any) {
        log.warn({ err: String(err?.message ?? err) }, "events loop");
      }
      await new Promise((r) => setTimeout(r, Number(process.env.LZ_EVENTS_MS ?? 3_000)));
    }
  };
  void loop();
}

export function eventRoutes(app: FastifyInstance) {
  app.get("/v1/events", (req, reply) => {
    const origin = String(req.headers.origin ?? "");
    reply.raw.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      ...(ORIGINS.includes(origin) ? { "access-control-allow-origin": origin } : {}),
    });
    reply.hijack();
    const send = (e: LzEvent) => reply.raw.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    for (const e of history.slice(-100)) send(e);
    subs.add(send);
    const ping = setInterval(() => reply.raw.write(": ping\n\n"), 15_000);
    req.raw.on("close", () => {
      clearInterval(ping);
      subs.delete(send);
    });
  });
}
