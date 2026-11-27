import { account, ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { logger } from "@lazarus/core/log";
import { Rebuilder } from "./rebuild.js";
import { Batcher } from "./batcher.js";
import { WithdrawalExecutor } from "./withdrawals.js";

const log = logger("operator");
const rest = makeRest();
const me = await account("OPERATOR");
const rebuilder = new Rebuilder(rest, ROLLUP_ID);
const batcher = new Batcher(rest, me, ROLLUP_ID, log);
const executor = new WithdrawalExecutor(rest, me, ROLLUP_ID, log);
const ROUND_MS = Number(process.env.LZ_OPERATOR_ROUND_MS ?? 15_000);

log("start", { rollup: ROLLUP_ID, submitter: me.cosmos });
for (;;) {
  try {
    const st = await rebuilder.rebuild();
    await batcher.tick(st.ledger).catch((e) => log("batch-error", { error: String(e?.message ?? e) }));
    await executor.tick(st.finalized).catch((e) => log("withdraw-error", { error: String(e?.message ?? e) }));
  } catch (e: any) {
    log("round-error", { error: String(e?.message ?? e) });
  }
  await new Promise((r) => setTimeout(r, ROUND_MS));
}
