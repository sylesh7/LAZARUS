import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { account, ROLLUP_ID, stateDir } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { logger } from "@lazarus/core/log";
import { startBudgetGuard } from "@lazarus/core/budget";
import { Rebuilder } from "./rebuild.js";
import { Batcher } from "./batcher.js";
import { WithdrawalExecutor } from "./withdrawals.js";

const log = logger("operator");

/**
 * Single-instance guard. Two operators on one rollup RACE: both plan batch N
 * from the same ledger, one wins and the other fails with
 * "the ledger you passed has root X, but the rollup's latest state root is Y".
 * That is wasted gas and a confusing log, so refuse to start twice.
 */
const PID_FILE = join(stateDir("operator"), "operator.pid");
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
if (existsSync(PID_FILE)) {
  const old = Number(readFileSync(PID_FILE, "utf8").trim());
  if (old && old !== process.pid && alive(old)) {
    log("refusing-to-start", { reason: "another operator is running", pid: old, pidFile: PID_FILE });
    process.exit(1);
  }
}
writeFileSync(PID_FILE, String(process.pid));
const release = () => {
  try {
    if (existsSync(PID_FILE) && Number(readFileSync(PID_FILE, "utf8").trim()) === process.pid) unlinkSync(PID_FILE);
  } catch {}
};
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => { release(); process.exit(0); });
process.on("exit", release);

const rest = makeRest();
const me = await account("OPERATOR");
startBudgetGuard("OPERATOR", me, log);
const rebuilder = new Rebuilder(rest, ROLLUP_ID);
const batcher = new Batcher(rest, me, ROLLUP_ID, log);
const executor = new WithdrawalExecutor(rest, me, ROLLUP_ID, log);
const ROUND_MS = Number(process.env.LZ_OPERATOR_ROUND_MS ?? 15_000);
/** 0 = run forever (the service). A positive value bounds a scripted run. */
const MAX_ROUNDS = Number(process.env.LZ_OPERATOR_ROUNDS ?? 0);

log("start", { rollup: ROLLUP_ID, submitter: me.cosmos, pid: process.pid, maxRounds: MAX_ROUNDS || "forever" });
for (let round = 1; ; round++) {
  try {
    const st = await rebuilder.rebuild();
    await batcher.tick(st.ledger).catch((e) => log("batch-error", { error: String(e?.message ?? e) }));
    await executor.tick(st.finalized).catch((e) => log("withdraw-error", { error: String(e?.message ?? e) }));
  } catch (e: any) {
    log("round-error", { error: String(e?.message ?? e) });
  }
  if (MAX_ROUNDS > 0 && round >= MAX_ROUNDS) {
    log("stop", { rounds: round });
    break;
  }
  await new Promise((r) => setTimeout(r, ROUND_MS));
}
release();
