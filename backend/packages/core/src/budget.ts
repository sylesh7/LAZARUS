import type { UnifiedAccount } from "@qorechain/sdk";
import { makeRest } from "./rest.js";

/**
 * Floors in uqor per role. A process whose account drops below its floor exits
 * with EX_CONFIG (78) and says why, so a bug cannot quietly drain the faucet
 * funds — under systemd it restarts and exits again until it is refunded, which
 * is a loud failure rather than a slow leak.
 *
 * Why a floor and not a cap: the faucet gives 100 QOR per account per 24 h, and
 * heartbeats are the main cost. This session's own numbers: five hosts ran ~3 h
 * unattended with three agents (two on the 20 s demo lease) and went from 16–31
 * QOR each to 0.006–0.067 — about 10 QOR per host per hour, 50 resurrections.
 * A floor would have stopped that after the first hour.
 *
 * Each floor can be overridden with LZ_FLOOR_<ROLE> (uqor), and the whole guard
 * with LZ_BUDGET=0 — needed to run a host that is already below its floor, e.g.
 * while testing with nearly empty accounts.
 */
export const FLOORS: Record<string, bigint> = {
  OPERATOR: 50_000_000n,
  HOST_A: 5_000_000n,
  HOST_B: 5_000_000n,
  HOST_C: 5_000_000n,
  HOST_D: 5_000_000n,
  HOST_E: 5_000_000n,
  WATCHER: 1_005_000_000n, // must keep the 1,000 QOR challenge bond + fees
};

export function floorFor(role: string): bigint | undefined {
  const env = process.env[`LZ_FLOOR_${role.toUpperCase()}`];
  if (env) return BigInt(env);
  return FLOORS[role];
}

export function startBudgetGuard(
  role: string,
  me: UnifiedAccount,
  log: (m: string, d?: Record<string, unknown>) => void,
  everyMs = Number(process.env.LZ_BUDGET_MS ?? 60_000),
) {
  if (process.env.LZ_BUDGET === "0") return log("budget-guard-off", { role });
  const floor = floorFor(role);
  if (!floor) return;
  const rest = makeRest();
  const tick = async () => {
    try {
      const bal = BigInt(await rest.getBalance(me.cosmos));
      if (bal < floor) {
        log("budget-floor", { role, balance: bal.toString(), floor: floor.toString(), hint: `pnpm pay OPERATOR ${role} <QOR> --send` });
        process.exit(78); // EX_CONFIG: systemd restarts; it will exit again until refunded
      }
    } catch {
      /* REST hiccup: try next tick */
    }
  };
  void tick();
  setInterval(tick, everyMs).unref();
}
