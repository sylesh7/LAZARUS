import { join } from "node:path";
import { account, HOST_ROLES, stateDir, type HostRole } from "@lazarus/core/env";
import { loadPeers, peerToken } from "@lazarus/core/peers";
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { logger } from "@lazarus/core/log";
import { makeRest } from "@lazarus/core/rest";
import { sealKeysOf } from "@lazarus/core/seal";
import { makeLLM } from "@lazarus/core/llm";
import { startBudgetGuard } from "@lazarus/core/budget";
import { BlobStore } from "./blobs.js";
import { startHttp } from "./http.js";
import { Daemon } from "./daemon.js";

const roleArg = process.argv[process.argv.indexOf("--role") + 1] as HostRole;
if (!HOST_ROLES.includes(roleArg)) throw new Error(`usage: pnpm host --role ${HOST_ROLES.join("|")}`);
const role = roleArg;
const log = logger(`host-${role}`);
const me = await account(role);
startBudgetGuard(role, me, log);
const peers = loadPeers();
const token = peerToken();
const blobs = new BlobStore(join(stateDir(`host-${role}`), "blobs"));
const feed = new InboxFeed(undefined, `host-${role}`);
const mirror = new Mirror(feed, undefined, { name: `host-${role}` });
const daemon = new Daemon({
  role,
  me,
  peers,
  token,
  blobs,
  feed,
  mirror,
  log,
  sealKeys: sealKeysOf(role),
  llm: makeLLM(),
  contentUrl: process.env.LZ_CONTENT_URL ?? "http://127.0.0.1:7200",
});

await startHttp({ port: peers[role].port, token, blobs, status: () => daemon.status() });
log("start", { role, evm: me.evm, qor: me.cosmos, port: peers[role].port });

const TICK_MS = Number(process.env.LZ_HOST_TICK_MS ?? 2_000);
for (;;) {
  try {
    await feed.sync();
    mirror.catchUp();
    const tip = BigInt(await makeRest().getLatestHeight());
    await daemon.tick(tip);
  } catch (e: any) {
    log("tick-error", { error: String(e?.message ?? e) });
  }
  await new Promise((r) => setTimeout(r, TICK_MS));
}
