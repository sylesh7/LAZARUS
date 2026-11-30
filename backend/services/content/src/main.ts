import Fastify from "fastify";
import { decodeQledgerTx, qledgerAccountId, verifyQledgerTx } from "@qorechain/rdk";
import { NET, ROLLUP_ID } from "@lazarus/core/env";
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { providerL2 } from "@lazarus/core/wallet";
import { hex } from "@lazarus/core/bytes";
import { logger } from "@lazarus/core/log";
import { PAGES, PRICE_UQOR } from "./pages.js";

const log = logger("content");
const provider = providerL2();
const feed = new InboxFeed(undefined, "content");
const mirror = new Mirror(feed, undefined, { track: true, name: "content" });
const used = new Set<string>();

async function sync() {
  await feed.sync();
  mirror.catchUp();
}

/** A payment counts once, if the post at `seq` is a valid qledger transfer to us that EXECUTED. */
function checkPayment(seq: bigint): { ok: true; payer: string } | { ok: false; why: string } {
  if (used.has(seq.toString())) return { ok: false, why: "payment already used" };
  const e = feed.entries.find((x) => x.seq === seq);
  if (!e) return { ok: false, why: "not in inbox yet" };
  const tx = decodeQledgerTx(e.payload);
  if (!tx || !verifyQledgerTx(tx, NET.chainId, ROLLUP_ID)) return { ok: false, why: "not a signed qledger tx" };
  if (!tx.to || hex(tx.to) !== provider.accountId) return { ok: false, why: "not paid to the provider" };
  if (tx.amount < PRICE_UQOR) return { ok: false, why: "underpaid" };
  if (!mirror.executed.has(seq)) return { ok: false, why: "payment did not execute (bad nonce or balance)" };
  return { ok: true, payer: hex(qledgerAccountId(tx.publicKey)) };
}

const app = Fastify({ logger: false });
app.get("/catalog", async () => ({ provider: provider.accountId, priceUqor: PRICE_UQOR.toString(), pages: PAGES.map((p) => ({ id: p.id, title: p.title })) }));
app.get<{ Params: { id: string }; Querystring: { seq?: string } }>("/pages/:id", async (req, reply) => {
  const page = PAGES.find((p) => p.id === Number(req.params.id));
  if (!page) return reply.code(404).send({ error: "no such page" });
  if (!req.query.seq) return reply.code(402).send({ error: "payment required", provider: provider.accountId, priceUqor: PRICE_UQOR.toString() });
  for (let i = 0; i < 10; i++) {
    await sync();
    const c = checkPayment(BigInt(req.query.seq));
    if (c.ok) {
      used.add(req.query.seq);
      log("served", { page: page.id, seq: req.query.seq, payer: c.payer });
      return { url: `lazarus-content://pages/${page.id}`, ...page };
    }
    if (c.why !== "not in inbox yet") return reply.code(402).send({ error: c.why });
    await new Promise((r) => setTimeout(r, 1500));
  }
  return reply.code(402).send({ error: "payment not seen in time" });
});

// D30: bind the port BEFORE the first sync, not after.
//
// A cold feed means reading the whole inbox — thousands of entries, each a REST
// round trip, while the API and five hosts compete for the same endpoint. The
// content service was taking minutes to bind :7200, so `/catalog` was dead and
// the console's page picker showed nothing, even though serving the catalog
// needs no chain data at all. Payment checks DO need the feed, and they already
// call `sync()` themselves per request (the retry loop above), so they stay
// correct while it catches up: an unsynced feed reports "not in inbox yet" and
// the loop waits, exactly as it does for a payment that has not landed.
await app.listen({ port: Number(process.env.LZ_CONTENT_PORT ?? 7200), host: "0.0.0.0" });
log("start", { provider: provider.accountId });
sync()
  .then(() => log("feed-ready", { head: feed.head.toString() }))
  .catch((e: unknown) => log("feed-sync-failed", { error: String((e as Error)?.message ?? e) }));
