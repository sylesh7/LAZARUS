import { existsSync, readFileSync } from "node:fs";
import { memo } from "./cache.js";
import { syncSoft } from "./soft.js";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { keccak256, type Hex } from "viem";
import { EVIDENCE_FILE, HOST_ROLES, NET, ROLLUP_ID, account, stateDir } from "@lazarus/core/env";
import { controlAddress, read } from "@lazarus/core/control";
import { listAgents } from "@lazarus/core/genesis";
import { observe } from "@lazarus/core/observe";
import { rankOf } from "@lazarus/core/lease";
import type { Mirror } from "@lazarus/core/mirror";
import { apiMirror } from "./mirror.js";
import { makeRest } from "@lazarus/core/rest";
import { receiptFor, verifyReceipt } from "@lazarus/core/receipts";
import { loadPeers } from "@lazarus/core/peers";
import { findMemKey, openCheckpointBlob } from "@lazarus/core/vault";
import { sealKeysOf } from "@lazarus/core/seal";
import type { InboxFeed } from "@lazarus/core/feed";
import { roleOf } from "./roles.js";
import { reportFile } from "./reports.js";
import type { AgentDetail, AgentSummary, TimelineItem } from "./types.js";

async function hostStatus(role: string): Promise<any | undefined> {
  const p = (loadPeers() as any)[role];
  try {
    return await fetch(`${p.url}/status`, {
      headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN ?? "" },
      signal: AbortSignal.timeout(2_000),
    }).then((r) => r.json());
  } catch {
    return undefined;
  }
}

/** All batches 0..n-1 (getBatch throws past the last index). */
/**
 * Every batch of a rollup, oldest first.
 *
 * D37: this used to fetch one index at a time until a 404 — 37 sequential REST
 * round trips once the operator had drained its backlog, about 15 seconds for
 * `/v1/batches`. The chain does not tell us how many there are, so a gap is
 * still the end marker, but a WINDOW of indexes can be asked for at once:
 * fetch a page in parallel, stop at the first missing index in it.
 */
export async function listBatches(rest: ReturnType<typeof makeRest>, rollupId: string, startIndex = 0) {
  const PAGE = 24;
  const out: any[] = [];
  for (let base = startIndex; ; base += PAGE) {
    const page = await Promise.all(
      Array.from({ length: PAGE }, (_, k) => rest.getBatch(rollupId, base + k).catch(() => undefined)),
    );
    for (const b of page) {
      if (!b) return out; // first gap: nothing beyond it
      out.push(b);
    }
  }
}

/** EVM native values are 18-decimal wei; QOR amounts elsewhere are 6-decimal uqor. */
const WEI_PER_UQOR = 1_000_000_000_000n;

/** How long a read result is reused. Chain state moves slower than this. */
const TTL = Number(process.env.LZ_API_CACHE_MS ?? 4_000);

export async function summarize(feed: InboxFeed, mirror: Mirror, agentId: Hex): Promise<AgentDetail> {
  const tip = BigInt(await makeRest().getLatestHeight());
  const o = await observe(feed, agentId, tip);
  const rec = listAgents().find((a) => a.agentId === agentId);
  mirror.catchUp();
  const posts = feed.postsOf(agentId);
  const lastHb = o.hbs.filter((h) => h.verified && h.epoch === o.view.epoch).at(-1);
  const lastCk = posts.filter((e) => e.post?.kind === "CHECKPOINT").at(-1);
  // D32: this used to be a sequential `for` loop with three awaits per host —
  // the key lookup, an HTTP /status fetch, and a `bondOf` contract read — so
  // five hosts cost fifteen round trips IN SERIES, per agent. `/v1/agents`
  // summarises every agent, so the console's first request took ~31s and every
  // page looked like it hung. The calls are independent: nothing here reads
  // another host's result. Done in parallel it is one round trip deep.
  const hosts: AgentDetail["hosts"] = await Promise.all(
    HOST_ROLES.map(async (r) => {
      const a = await account(r);
      const [st, bond] = await Promise.all([hostStatus(r), read<bigint>("bondOf", [agentId, a.evm])]);
      const sup = st?.supervisors?.find((s: any) => s.agentId === agentId);
      return {
        role: r,
        evm: a.evm.toLowerCase(),
        state: (st ? (sup?.state ?? "BACKUP") : "DOWN") as any,
        // D33: `bondOf` is an EVM value in WEI (18 decimals); every other money
        // field this API serves is uqor (6). Served raw, a 1 QOR bond rendered
        // in the console as "1,000,000,000,000.0 QOR" — the UI's `qor()`
        // divides by 1e6, which is right for uqor and a million times wrong for
        // wei. Converted here so the whole payload speaks one unit.
        bond: (bond / WEI_PER_UQOR).toString(),
        slashed: o.slashed.has(a.evm.toLowerCase()),
        rank: rankOf(o.view, a.evm as Hex),
      };
    }),
  );
  const resurrections = await Promise.all(
    posts
      .filter((e) => e.post?.kind === "RESURRECTION")
      .map(async (e) => ({
        newEpoch: String(e.post!.body.newEpoch),
        oldHost: await roleOf(e.post!.body.oldHost),
        newHost: await roleOf(e.post!.body.newHost),
        takeoverTx: e.post!.body.takeoverTx,
        height: e.height.toString(),
      })),
  );
  return {
    agentId,
    name: rec?.name ?? agentId.slice(0, 10),
    profile: (rec?.profile ?? "demo") as any,
    epoch: o.view.epoch.toString(),
    holderRole: await roleOf(o.view.holder),
    alive: o.lease.alive,
    paused: o.lease.paused,
    leaseUntil: o.lease.leaseUntil.toString(),
    tip: tip.toString(),
    walletBalance: mirror.account(o.view.wallet).balance.toString(),
    step: lastCk ? Number(lastCk.post!.body.taskStep) : 0,
    done: false, // filled in by /v1/agents/:id from the decrypted checkpoint
    hosts,
    ownerKeyHash: o.view.ownerKeyHash,
    wallet: o.view.wallet,
    threshold: o.view.threshold,
    leaseBlocks: o.view.leaseBlocks.toString(),
    graceBlocks: o.view.graceBlocks.toString(),
    lastHeartbeat: lastHb
      ? { seq: lastHb.seq.toString(), height: lastHb.height.toString(), host: await roleOf(lastHb.host) }
      : undefined,
    lastCheckpoint: lastCk
      ? {
          id: keccak256(lastCk.payload),
          seq: String(lastCk.post!.body.seq),
          step: Number(lastCk.post!.body.taskStep),
          height: lastCk.height.toString(),
        }
      : undefined,
    resurrections,
    suspicious: [],
  };
}

/**
 * The agent's memory as the OWNER can read it: fetch the checkpoint blob from
 * any host and decrypt it with the owner's own memory-epoch key. The API never
 * asks a host what the agent remembers — it reads the ciphertext and opens it
 * itself, which is the only version worth showing anyone.
 */
export async function memoryOf(feed: InboxFeed, agentId: Hex) {
  const ck = feed.postsOf(agentId).filter((e) => e.post?.kind === "CHECKPOINT").at(-1);
  if (!ck) return { nodes: [] as any[] };
  const b = ck.post!.body;
  let blob: Uint8Array | undefined;
  for (const p of Object.values(loadPeers())) {
    const r = await fetch(`${(p as any).url}/blobs/${b.blobCommit}`, {
      headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN ?? "" },
      signal: AbortSignal.timeout(3_000),
    }).catch(() => undefined);
    if (r?.ok) {
      blob = new Uint8Array(await r.arrayBuffer());
      break;
    }
  }
  if (!blob) return { error: "blob unavailable", nodes: [] as any[] };
  const ek = findMemKey(feed, agentId, b.memEpoch, sealKeysOf("OWNER"));
  if (!ek) return { error: "owner cannot open this memory epoch (forgotten?)", nodes: [] as any[] };
  const snap = openCheckpointBlob<any>(blob, ek);
  return {
    checkpointId: keccak256(ck.payload),
    epoch: String(b.epoch),
    memEpoch: String(b.memEpoch),
    step: snap.runtime.step,
    done: snap.runtime.done,
    skip: snap.runtime.task.skip ?? [],
    nodes: snap.runtime.nodes.map((n: any) => ({
      id: n.id,
      kind: n.kind,
      parents: n.parents,
      preview: String(n.content).slice(0, 140),
      flags: n.flags ?? [],
      mem: n.mem,
      step: n.step,
    })),
  };
}

export function readRoutes(app: FastifyInstance, feed: InboxFeed) {
  const mirror = apiMirror(feed);
  app.get("/v1/config", async () => ({
    chainId: NET.chainId,
    evmChainId: NET.evmChainId,
    rollupId: ROLLUP_ID,
    control: controlAddress(),
    explorer: NET.explorer,
    hosts: await Promise.all(
      HOST_ROLES.map(async (r) => {
        const a = await account(r);
        return { role: r, evm: a.evm.toLowerCase(), qor: a.cosmos, url: (loadPeers() as any)[r].url };
      }),
    ),
  }));

  app.get("/v1/agents", async () => {
    await syncSoft(feed, app.log);
    // Agents are independent of each other too, so they summarise together.
    return memo("agents", TTL, () => Promise.all(listAgents().map((a) => summarize(feed, mirror, a.agentId))));
  });

  app.get<{ Params: { id: Hex } }>("/v1/agents/:id", async (req) => {
    await syncSoft(feed, app.log);
    return memo(`agent:${req.params.id}`, TTL, async () => {
      const d = await summarize(feed, mirror, req.params.id);
      const mem = await memoryOf(feed, req.params.id);
      d.suspicious = (mem.nodes ?? []).filter((n: any) => n.flags.includes("suspicious")).map((n: any) => ({ nodeId: n.id, preview: n.preview }));
      d.done = (mem as any).done ?? false;
      return d;
    });
  });

  app.get<{ Params: { id: Hex } }>("/v1/agents/:id/memory", async (req) => {
    await syncSoft(feed, app.log);
    return memo(`memory:${req.params.id}`, TTL, () => memoryOf(feed, req.params.id));
  });

  app.get<{ Params: { id: Hex }; Querystring: { limit?: string } }>("/v1/agents/:id/timeline", async (req) => {
    await syncSoft(feed, app.log);
    const lim = Number(req.query.limit ?? 100);
    const items: TimelineItem[] = [];
    for (const e of feed.postsOf(req.params.id).slice(-lim).reverse()) {
      items.push({
        seq: e.seq.toString(),
        height: e.height.toString(),
        kind: e.post!.kind,
        posterRole: await roleOf(e.poster),
        summary:
          e.post!.kind === "HEARTBEAT"
            ? `epoch ${e.post!.body.epoch} seq ${e.post!.body.seq}`
            : e.post!.kind === "CHECKPOINT"
              ? `step ${e.post!.body.taskStep}, ${e.post!.body.nodeCount} memories`
              : e.post!.kind,
        blockUrl: `${NET.explorer}/block/${e.height}`,
      });
    }
    return items;
  });

  app.get("/v1/batches", async () => {
    const list = await memo("batches", TTL, () => listBatches(makeRest(), ROLLUP_ID));
    return list.map((b) => ({
      index: b.batchIndex,
      status: b.status,
      // `txCount` is how many L2 transactions the batch settled, and
      // `submittedAt`/`finalizedAt` are BLOCK HEIGHTS, not timestamps (BatchView
      // documents that releases before 0.6.0 got this wrong and broke every
      // challenge deadline). The rollup page needs all three to show how long a
      // batch has left in its challenge window, so they are served rather than
      // dropped.
      txCount: b.txCount,
      submittedAt: b.submittedAt,
      finalizedAt: b.finalizedAt,
      inboxStart: b.inboxStart,
      inboxEnd: b.inboxEnd,
      stateRoot: b.stateRoot,
      withdrawalsRoot: b.withdrawalsRoot,
    }));
  });

  app.get<{ Params: { batch: string } }>("/v1/receipts/:batch", async (req) => {
    const receipt = await receiptFor(Number(req.params.batch));
    return { receipt, verification: await verifyReceipt(receipt) };
  });

  app.post<{ Body: { receipt: any } }>("/v1/receipts/verify", async (req) => verifyReceipt(req.body.receipt));

  app.get("/v1/metrics", async () => {
    const f = join(stateDir("metrics"), "resurrections.ndjson");
    const res = existsSync(f)
      ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))
      : [];
    const t = join(stateDir("metrics"), "resurrection-timing.ndjson");
    const timing = existsSync(t)
      ? readFileSync(t, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))
      : [];
    const g = join(stateDir("gates"), "p25-resurrection.json"); // saved by the gate runner (Phase 0)
    return {
      resurrections: res,
      timing,
      liveResurrectionGate: existsSync(g) ? JSON.parse(readFileSync(g, "utf8")) : null,
    };
  });

  app.get<{ Params: { hash: string } }>("/v1/reports/:hash", async (req, reply) => {
    const f = reportFile(req.params.hash);
    if (!/^0x[0-9a-f]{64}$/i.test(req.params.hash) || !existsSync(f)) return reply.code(404).send({ error: "no such report" });
    return JSON.parse(readFileSync(f, "utf8"));
  });

  app.get("/v1/evidence", async () =>
    existsSync(EVIDENCE_FILE)
      ? readFileSync(EVIDENCE_FILE, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))
      : [],
  );

  /**
   * The paid page catalog, proxied from the content service.
   *
   * The UI needs it to let the owner choose which pages a new agent should read
   * (`/v1/agents/prepare` takes `pages: number[]`), and to label a memory node's
   * source by title instead of a bare page number. It is proxied rather than
   * re-declared here so there is ONE source of truth: the service that actually
   * sells the pages and sets `priceUqor`. A copy in the API would drift the
   * moment a page or a price changed, and the UI would quote the wrong figure.
   *
   * The content service is not public, so a failure returns an empty catalog
   * with the reason rather than a 500 — the page picker degrades to "no pages
   * available" instead of taking the whole owner console down with it.
   */
  app.get("/v1/catalog", async (_req, reply) => {
    const base = (process.env.LZ_CONTENT_URL ?? "http://127.0.0.1:7200").replace(/\/$/, "");
    try {
      const r = await fetch(`${base}/catalog`, { signal: AbortSignal.timeout(5_000) });
      if (!r.ok) throw new Error(`content service HTTP ${r.status}`);
      return await r.json();
    } catch (e: any) {
      reply.code(200);
      return { provider: "", priceUqor: "0", pages: [], error: `catalog unavailable: ${String(e?.message ?? e)}` };
    }
  });
}
