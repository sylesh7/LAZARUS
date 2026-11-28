import { challengeBatchMsg, fraudProofForBatch, transitionRootValidator, watchBatches, type BatchDeadline, type BatchStatus, type BatchView } from "@qorechain/rdk";
import type { UnifiedAccount } from "@qorechain/sdk";
import { ROLLUP_ID } from "@lazarus/core/env";
import { rdkClient } from "@lazarus/core/receipts";
import { sendNative, type Msg } from "@lazarus/core/native";
import { evidence, type Logger } from "@lazarus/core/log";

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

export function startBatchWatch(me: UnifiedAccount, log: Logger) {
  const client = rdkClient(); // robust REST inside (Phase 16)
  const inFlight = new Set<number>();
  const challenge = async (batch: BatchView) => {
    if (inFlight.has(batch.batchIndex)) return;
    inFlight.add(batch.batchIndex);
    try {
      const proof = await fraudProofForBatch(client, ROLLUP_ID, batch);
      if (!proof) {
        // Canonical root after all: a challenge would be dismissed and forfeit
        // the bond. Stay in `inFlight` so we do not re-derive it every poll.
        log("no-winning-proof", { batch: batch.batchIndex });
        return;
      }
      const r = await sendNative(
        me,
        [challengeBatchMsg({ challenger: me.cosmos, rollupId: ROLLUP_ID, batchIndex: batch.batchIndex, proof }) as Msg],
        { kind: "challenge" },
      );
      evidence("fraud-challenge", r.transactionHash, {
        batch: batch.batchIndex,
        submitterStateRoot: batch.stateRoot,
        proofBytes: proof.length,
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
