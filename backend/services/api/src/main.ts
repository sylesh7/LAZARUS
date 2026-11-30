import Fastify from "fastify";
import { syncSoft } from "./soft.js";
import cors from "@fastify/cors";
import { InboxFeed } from "@lazarus/core/feed";
import { ownerRoutes, ORIGINS } from "./owner.js";
import { actionRoutes } from "./actions.js";
import { readRoutes } from "./read.js";
import { startEvents, eventRoutes } from "./events.js";
import { voiceRoutes } from "./voice.js";
import { demoRoutes } from "./demo.js";
import { apiMirror } from "./mirror.js";

const app = Fastify({ logger: { level: "info" }, bodyLimit: 1024 * 1024 });
await app.register(cors, { origin: ORIGINS, credentials: false });
const feed = new InboxFeed(undefined, "api");

// D38: save the feed cache on the way out.
//
// Rebuilding it cold costs SEVEN AND A HALF MINUTES — 2,982 inbox entries, each
// needing its posted data fetched and hashed against the accumulator (measured:
// feed.sync 453s, mirror.catchUp 144s, while the per-request work is only ~4s).
// The cache is written at most once a minute to keep a 17 MB synchronous write
// off the hot path, so a service stopped before that tick lost everything and
// started cold again. Restarting during development therefore cost 7.5 minutes
// every time, which is what made the console feel permanently broken.
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.once(sig, () => {
    try {
      feed.save();
      // D40: and the qledger mirror, which is the OTHER cold cost. The feed
      // cache made `feed.sync` instant and left a 44s inbox replay behind it,
      // so /v1/agents still took a minute on the first call after a restart.
      apiMirror(feed).persist(true);
      app.log.info(
        { head: feed.head.toString(), mirror: apiMirror(feed).appliedSeq.toString() },
        "feed cache and mirror snapshot saved on shutdown",
      );
    } catch {
      /* exiting anyway */
    }
    process.exit(0);
  });
}

app.get("/health", async () => ({ ok: true, rpId: process.env.LZ_RP_ID ?? "localhost", origins: ORIGINS }));
ownerRoutes(app);
actionRoutes(app, feed);
readRoutes(app, feed); // Phase 31
eventRoutes(app); // Phase 31
voiceRoutes(app, feed); // Phase 32
demoRoutes(app, feed); // Phase 31
startEvents(feed, app.log); // Phase 31

// D36: bind the port BEFORE the first feed sync, not after.
//
// A cold or rebuilt feed means reading thousands of inbox entries over REST
// before `listen()` was ever reached, so :7300 refused connections for a
// minute or more on every restart and the console looked dead. Nothing about
// serving requests needs that to have finished: `startEvents` syncs on its own
// loop, and every read goes through `syncSoft`, which serves what the feed has
// already authenticated and refreshes behind the request. The port is up in
// about a second; the feed fills in behind it.
await app.listen({ port: Number(process.env.LZ_API_PORT ?? 7300), host: "0.0.0.0" });

// D43: warm the caches from the feed we ALREADY have. Do not wait for a sync.
//
// The warm-up used to chain off `syncSoft`, so "caches warm" could not be
// logged until a full sync finished. It never did, and the reason is not a bug
// to fix but a rate to respect: reading one inbox entry from the public
// endpoint costs about 1.3s (measured: 31 entries in 40.8s), every read in the
// process is spaced 140ms by `politeFetch`, and seven LAZARUS services share
// that one endpoint. Meanwhile five hosts post heartbeats continuously, so the
// inbox head keeps moving. The API was chasing a head that recedes as fast as
// it advances, and `dev:up` sat at "waiting for caches to warm" until it gave
// up at 240s.
//
// Being a few entries behind is the normal, intended state of this service -
// that is exactly what `syncSoft` is for, and nothing unauthenticated is ever
// served. So the caches are built from the cached feed immediately, and the
// sync catches up behind them. The console is usable in seconds and gets
// fresher on its own.
const base = `http://127.0.0.1:${Number(process.env.LZ_API_PORT ?? 7300)}`;
void (async () => {
  for (const path of ["/v1/agents", "/v1/batches"]) await fetch(base + path).catch(() => undefined);
  app.log.info({ head: feed.head.toString() }, "caches warm");
})();

// Separately, and without blocking any of the above, catch up to the chain.
void syncSoft(feed, app.log).then(() => {
  app.log.info({ head: feed.head.toString() }, "feed ready");
});
