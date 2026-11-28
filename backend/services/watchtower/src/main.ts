import { account } from "@lazarus/core/env";
import { logger } from "@lazarus/core/log";
import { startBudgetGuard } from "@lazarus/core/budget";
import { startBatchWatch } from "./batches.js";
import { startEquivocationWatch } from "./equivocation.js";

const log = logger("watchtower");
const me = await account("WATCHER");
log("start", { watcher: me.cosmos, evm: me.evm });
startBudgetGuard("WATCHER", me, log);
startBatchWatch(me, log);
startEquivocationWatch(me, log);
await new Promise(() => {}); // run forever
