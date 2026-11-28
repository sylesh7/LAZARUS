import {
  EMPTY_INBOX_ACC,
  QledgerLedger,
  buildQledgerFraudProof,
  checkQledgerFraud,
  executeQledger,
  isRestNotFound,
  qledgerAccumulate,
  type BatchView,
  type RestClient,
} from "@qorechain/rdk";
import { NET } from "@lazarus/core/env";
import { fetchEntriesSafe } from "@lazarus/core/rest";
import { hex } from "@lazarus/core/bytes";

export interface QledgerFraudProofResult {
  proof: Uint8Array;
  honestStateRoot: string;
  claimedStateRoot: string;
  entries: number;
}

/**
 * The fraud proof a **qledger-v1** rollup's on-chain verifier accepts.
 *
 * D19. The RDK ships TWO incompatible fraud-proof encodings, and the obvious
 * helper returns the wrong one for this rollup:
 *
 *   - `fraudProof` / `fraudProofForBatch` → the GENERIC form, exactly 64 bytes
 *     of `prevStateRoot || correctStateRoot`.
 *   - `buildQledgerFraudProof` → the QLEDGER form that `checkQledgerFraud`
 *     decodes: `magic(4) ver(1) accFrom(32) n(2) entries… m(2) witnesses…`.
 *
 * `qledger-v1` is judged by the second. Sending the first is rejected with
 * `qledger: malformed fraud proof: invalid proof`, which costs the challenge
 * gas AND lets the fraudulent batch finalize, because a watchtower that
 * believes it has challenged stops trying. We hit precisely that on batch 2 of
 * `lazarus-1` (failed challenge tx F0A503D569CA…); the detection was right and
 * only the encoding was wrong.
 *
 * Returns `undefined` — never a guess — whenever the batch cannot be proven
 * fraudulent, so a challenge is only ever broadcast when the chain's own
 * decision function has already returned `true` locally.
 */
export async function qledgerFraudProof(
  rest: RestClient,
  rollupId: string,
  batch: BatchView,
): Promise<QledgerFraudProofResult | undefined> {
  const env = { chainId: NET.chainId, rollupId };

  // 1. Replay the canonical prefix to reach this batch's parent state and the
  //    inbox accumulator at its `inboxStart`. A rejected batch never moved the
  //    state, so it is skipped rather than replayed.
  const ledger = new QledgerLedger();
  let acc: Uint8Array | string = EMPTY_INBOX_ACC;
  for (let i = 0; i < batch.batchIndex; i++) {
    let b: BatchView;
    try {
      b = await rest.getBatch(rollupId, i);
    } catch (e) {
      if (isRestNotFound(e)) break;
      throw e;
    }
    if (b.status === "rejected") continue;
    const prefix = await fetchEntriesSafe(rest, { chainId: NET.chainId, rollupId, from: b.inboxStart, to: b.inboxEnd, accFrom: acc });
    executeQledger(env, ledger, prefix);
    acc = qledgerAccumulate({ chainId: NET.chainId, rollupId, from: b.inboxStart, accFrom: acc, entries: prefix });
  }

  // The proof is about a transition OUT OF a specific parent state. If our
  // replay does not reproduce the parent the batch claims, we cannot speak to
  // this batch at all, and a challenge would forfeit the bond.
  if (hex(ledger.root()) !== hex(batch.prevStateRoot)) return undefined;

  // 2. The entries the batch itself consumed.
  const entries = await fetchEntriesSafe(rest, { chainId: NET.chainId, rollupId, from: batch.inboxStart, to: batch.inboxEnd, accFrom: acc });
  const { proof, honest } = buildQledgerFraudProof(env, ledger.clone(), acc, entries);
  if (hex(honest.stateRoot) === hex(batch.stateRoot)) return undefined; // canonical after all

  // 3. Decide it exactly as the chain will, BEFORE spending anything. This is
  //    the step whose absence cost us a challenge: the encoding error was
  //    detectable offline for free.
  const decides = checkQledgerFraud(
    env,
    {
      inboxStart: batch.inboxStart,
      inboxEnd: batch.inboxEnd,
      dataHash: batch.dataHash,
      prevStateRoot: batch.prevStateRoot,
      stateRoot: batch.stateRoot,
      withdrawalsRoot: batch.withdrawalsRoot,
    },
    proof,
  );
  if (!decides) return undefined;

  return { proof, honestStateRoot: hex(honest.stateRoot), claimedStateRoot: hex(batch.stateRoot), entries: entries.length };
}
