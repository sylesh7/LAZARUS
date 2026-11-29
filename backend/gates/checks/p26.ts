import { existsSync, readFileSync, rmSync } from "node:fs";
import { EVIDENCE_FILE, NET, ROLLUP_ID, account } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { getJson } from "@lazarus/core/polite";
import { uqorToQor } from "@lazarus/core/bytes";
import { PAUSE_FILE } from "../../services/operator/src/batcher.js";
import type { Check } from "../types.js";

/** Evidence lines of one kind, newest last. */
function evidenceOf(kind: string): any[] {
  if (!existsSync(EVIDENCE_FILE)) return [];
  return readFileSync(EVIDENCE_FILE, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return undefined;
      }
    })
    .filter((x) => x?.kind === kind);
}

export const checks: Check[] = [
  {
    id: "p26-challenge-gate",
    title: "the watchtower challenges a submitted batch and never a terminal one",
    kind: "unit",
    files: ["services/watchtower/test/batches.test.ts"],
  },
  {
    id: "p26-fraud-slashed",
    title: "a forged batch was rejected on chain, ATTACKER's bond slashed, WATCHER's challenge is what did it",
    kind: "read",
    run: async (ctx) => {
      const rest = makeRest();
      const atk = await account("ATTACKER");
      const wat = await account("WATCHER");

      // D21: a rejected batch is NOT part of the canonical chain, so the chain
      // leaves it out of BOTH `getLatestBatch` and `listBatches` — with batch 2
      // rejected, `getLatestBatch` still reports batch 1 as the head. A scan
      // DOWN from the head can therefore never see it, which is exactly how
      // this check failed after a slash it should have confirmed. Rejected
      // batches sit ABOVE the canonical head, so probe upward from it to the
      // first gap, then fall back to a downward scan.
      const latest = await rest.getLatestBatch(ROLLUP_ID).catch(() => undefined);
      if (!latest) throw new Error("no batches yet");
      let rejected: number | undefined;
      for (let i = latest.batchIndex + 1; ; i++) {
        const b = await rest.getBatch(ROLLUP_ID, i).catch(() => undefined);
        if (!b) break; // first gap: nothing beyond the canonical head
        if (b.status === "rejected") {
          rejected = i;
          break;
        }
      }
      if (rejected === undefined) {
        for (let i = latest.batchIndex; i >= 0; i--) {
          const b = await rest.getBatch(ROLLUP_ID, i).catch(() => undefined);
          if (b?.status === "rejected") {
            rejected = i;
            break;
          }
        }
      }
      if (rejected === undefined) throw new Error("no rejected batch yet (run pnpm attack:bad-batch with the watchtower running)");

      const bond = await rest.getSubmitterBond(ROLLUP_ID, atk.cosmos).catch(() => ({ amount: "0" }) as any);
      if (BigInt(bond.amount) !== 0n) throw new Error(`attacker bond still ${uqorToQor(BigInt(bond.amount))}`);
      ctx.log(`batch ${rejected} rejected; attacker bond 0`);

      // The doc stops at "a batch is rejected". That alone does not show OUR
      // watchtower rejected it, so verify the challenge tx: it must exist, have
      // succeeded, and name WATCHER as its sender.
      const ch = evidenceOf("fraud-challenge").filter((e) => Number(e.batch) === rejected).at(-1);
      if (!ch) throw new Error(`batch ${rejected} is rejected but no fraud-challenge evidence names it`);
      const { status, body } = await getJson<any>(`${NET.rest}/cosmos/tx/v1beta1/txs/${ch.txHash}`);
      if (status !== 200) throw new Error(`challenge tx ${ch.txHash} unreadable (HTTP ${status})`);
      if (Number(body?.tx_response?.code ?? 1) !== 0) throw new Error(`challenge tx ${ch.txHash} failed: ${body?.tx_response?.raw_log}`);
      const senders = JSON.stringify(body?.tx?.body?.messages ?? []);
      if (!senders.includes(wat.cosmos)) throw new Error(`challenge tx ${ch.txHash} was not sent by WATCHER`);
      ctx.log(`challenged by WATCHER in ${ch.txHash} (${ch.proofBytes} proof bytes)`);

      if (existsSync(PAUSE_FILE())) {
        rmSync(PAUSE_FILE());
        ctx.log("operator resumed (PAUSED file removed)");
      }
    },
  },
];
