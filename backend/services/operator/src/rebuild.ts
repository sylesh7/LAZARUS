import { EMPTY_INBOX_ACC, QledgerLedger, executeQledger, isRestNotFound, qledgerAccumulate, type QledgerWithdrawal, type RestClient } from "@qorechain/rdk";
import { NET } from "@lazarus/core/env";
import { fetchEntriesSafe } from "@lazarus/core/rest";
import { hex, isZeroHex } from "@lazarus/core/bytes";

export interface Rebuilt {
  ledger: QledgerLedger;
  nextIndex: number;
  finalized: { index: number; withdrawals: QledgerWithdrawal[] }[];
  pendingIndexes: number[];
}

interface Checkpoint {
  upto: number;
  ledger: QledgerLedger;
  acc: Uint8Array | string;
  finalized: { index: number; withdrawals: QledgerWithdrawal[] }[];
}

/**
 * Re-execute every non-rejected batch from the chain, in order, and verify both
 * roots. Keeps an in-memory checkpoint after the longest finalized prefix so a
 * round only re-executes the pending tail.
 */
export class Rebuilder {
  private cp?: Checkpoint;
  constructor(private readonly rest: RestClient, private readonly rollupId: string) {}

  async rebuild(): Promise<Rebuilt> {
    const env = { chainId: NET.chainId, rollupId: this.rollupId };
    const ledger = this.cp ? this.cp.ledger.clone() : new QledgerLedger();
    let acc: Uint8Array | string = this.cp ? this.cp.acc : EMPTY_INBOX_ACC;
    const finalized = this.cp ? [...this.cp.finalized] : [];
    const pendingIndexes: number[] = [];
    let prefixFinal = true;
    let i = this.cp ? this.cp.upto : 0;
    for (; ; i++) {
      let b;
      try {
        b = await this.rest.getBatch(this.rollupId, i);
      } catch (e) {
        if (isRestNotFound(e)) break;
        throw e;
      }
      if (b.status === "rejected") {
        prefixFinal = false;
        continue;
      }
      const entries = await fetchEntriesSafe(this.rest, { chainId: NET.chainId, rollupId: this.rollupId, from: b.inboxStart, to: b.inboxEnd, accFrom: acc });
      const res = executeQledger(env, ledger, entries);
      if (hex(res.stateRoot) !== hex(b.stateRoot)) throw new Error(`batch ${i} state root ≠ re-execution (status ${b.status}): refusing to build on it`);
      const ours = isZeroHex(res.withdrawalsRoot) ? "" : hex(res.withdrawalsRoot);
      const theirs = isZeroHex(b.withdrawalsRoot) ? "" : hex(b.withdrawalsRoot);
      if (ours !== theirs) throw new Error(`batch ${i} withdrawals root ≠ re-execution (status ${b.status})`);
      acc = qledgerAccumulate({ chainId: NET.chainId, rollupId: this.rollupId, from: b.inboxStart, accFrom: acc, entries });
      if (b.status === "finalized") {
        finalized.push({ index: i, withdrawals: res.withdrawals });
        if (prefixFinal) this.cp = { upto: i + 1, ledger: ledger.clone(), acc, finalized: [...finalized] };
      } else {
        prefixFinal = false;
        pendingIndexes.push(i);
      }
    }
    return { ledger, nextIndex: i, finalized, pendingIndexes };
  }
}
