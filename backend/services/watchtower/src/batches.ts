import { challengeBatchMsg, transitionRootValidator, watchBatches, type BatchDeadline, type BatchStatus, type BatchView } from "@qorechain/rdk";
import type { UnifiedAccount } from "@qorechain/sdk";
import { ROLLUP_ID } from "@lazarus/core/env";
import { rdkClient } from "@lazarus/core/receipts";
import { sendNative, simulateNative, type Msg } from "@lazarus/core/native";
import { evidence, type Logger } from "@lazarus/core/log";
import { qledgerFraudProof } from "./qledger-fraud.js";

/**
 * `BATCH_STATUSES` is exactly submitted | challenged | finalized | rejected, so
 * `submitted` is the only challengeable one: `challenged` already has a
 * challenge against it, and the other two are terminal (`isBatchFinal`).
 * Challenging anything else is dismissed and forfeits the bond, so this gate is
 * a money guard, not a tidiness one — the doc's listing has no such gate.
 */
const CHALLENGEABLE: BatchStatus = "submitted";

/** Whether a batch in this status can still be challenged profitably. */
export const worthChallenging = (status: string): boolean => status === CHALLENGEABLE;

/**
 * D20. Challenge gas is not a constant. A qledger-v1 fraud proof carries every
 * entry the batch consumed (up to 64 posts of up to 6 KiB) plus an account
 * witness per touched account, so it ranges from a few KB to a few hundred KB —
 * and Cosmos charges `txSize` gas per byte BEFORE the verifier runs at all. The
 * fixed `challenge: 1_500_000` did not even cover the txSize of batch 2's
 * 188 KB proof (`out of gas in location: txSize; gasUsed: 1977264`), so the
 * challenge was lost while the fraud sat there valid. Simulate, add a margin,
 * and keep a size-derived floor for proofs too large for the simulate envelope.
 */
export const gasFloorFor = (proofBytes: number) => 12 * proofBytes + 2_500_000;

async function challengeGas(me: UnifiedAccount, msg: Msg, proofBytes: number, log: Logger): Promise<number> {
  const override = process.env.LZ_GAS_CHALLENGE;
  if (override) return Number(override);
  const sim = await simulateNative(me, [msg]).catch((e: any) => ({ ok: false as const, error: String(e?.message ?? e) }));
  if (sim.ok) return Math.ceil(sim.gasUsed * 1.4);
  const floor = gasFloorFor(proofBytes);
  log("challenge-sim-failed", { error: sim.error, usingFloor: floor });
  return floor;
}

export function startBatchWatch(me: UnifiedAccount, log: Logger) {
  const client = rdkClient(); // robust REST inside (Phase 16)
  const inFlight = new Set<number>();
  const challenge = async (batch: BatchView) => {
    if (inFlight.has(batch.batchIndex)) return;
    inFlight.add(batch.batchIndex);
    try {
      // D19: the qledger-v1 encoding, NOT `fraudProofForBatch`'s generic one.
      // This already ran the chain's `checkQledgerFraud` locally, so a proof
      // coming back here is one the verifier accepts.
      const won = await qledgerFraudProof(client.rest, ROLLUP_ID, batch);
      if (!won) {
        // Canonical root after all, or a parent state we cannot reproduce:
        // a challenge would be dismissed and forfeit the bond. Stay in
        // `inFlight` so we do not re-derive it every poll.
        log("no-winning-proof", { batch: batch.batchIndex });
        return;
      }
      const msg = challengeBatchMsg({ challenger: me.cosmos, rollupId: ROLLUP_ID, batchIndex: batch.batchIndex, proof: won.proof }) as Msg;
      const gas = await challengeGas(me, msg, won.proof.length, log);
      log("challenging", { batch: batch.batchIndex, proofBytes: won.proof.length, gas });
      const r = await sendNative(me, [msg], { kind: "challenge", gas });
      evidence("fraud-challenge", r.transactionHash, {
        batch: batch.batchIndex,
        submitterStateRoot: batch.stateRoot,
        honestStateRoot: won.honestStateRoot,
        entries: won.entries,
        proofBytes: won.proof.length,
        gas,
      });
      log("challenged", { batch: batch.batchIndex, tx: r.transactionHash });
    } catch (e: any) {
      inFlight.delete(batch.batchIndex);
      log("challenge-error", { batch: batch.batchIndex, error: String(e?.message ?? e) });
    }
  };
  return watchBatches(client, ROLLUP_ID, {
    intervalMs: Number(process.env.LZ_WATCH_MS ?? 4_000),
    validate: transitionRootValidator(client, ROLLUP_ID),
    onBatch: (b) => log("batch-seen", { index: b.batchIndex, status: b.status, inboxEnd: b.inboxEnd }),
    onInvalid: (info: BatchDeadline) => {
      if (!worthChallenging(info.batch.status)) {
        log("invalid-but-closed", { index: info.batch.batchIndex, status: info.batch.status });
        return;
      }
      void challenge(info.batch);
    },
    onDeadline: (info: BatchDeadline) => log("deadline-near", { index: info.batch.batchIndex, window: info.window }),
    onError: (e) => log("watch-error", { error: String((e as Error)?.message ?? e) }),
  });
}
