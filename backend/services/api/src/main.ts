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

const app = Fastify({ logger: { level: "info" }, bodyLimit: 1024 * 1024 });
await app.register(cors, { origin: ORIGINS, credentials: false });
const feed = new InboxFeed(undefined, "api");
// Startup must not depend on a readable chain, or the port never binds.
await syncSoft(feed);

app.get("/health", async () => ({ ok: true, rpId: process.env.LZ_RP_ID ?? "localhost", origins: ORIGINS }));
ownerRoutes(app);
actionRoutes(app, feed);
readRoutes(app, feed); // Phase 31
eventRoutes(app); // Phase 31
voiceRoutes(app, feed); // Phase 32
demoRoutes(app, feed); // Phase 31
startEvents(feed, app.log); // Phase 31

await app.listen({ port: Number(process.env.LZ_API_PORT ?? 7300), host: "0.0.0.0" });
