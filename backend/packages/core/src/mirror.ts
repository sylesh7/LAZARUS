import { QledgerLedger, executeQledger, type QledgerWithdrawal } from "@qorechain/rdk";
import { NET, ROLLUP_ID } from "./env.js";
import { bytes } from "./bytes.js";
import type { FeedEntry, InboxFeed } from "./feed.js";

/**
 * The qledger state at the inbox HEAD, computed with the RDK's executor (the
 * same rules the chain re-runs in a fraud proof). Batches settle this state
 * later; the outcome of every entry is already fixed by inbox order (F12).
 */
export class Mirror {
  readonly ledger = new QledgerLedger();
  readonly withdrawals: (QledgerWithdrawal & { seq: bigint })[] = [];
  private applied = 0n;

  constructor(private readonly feed: InboxFeed, private readonly rollupId: string = ROLLUP_ID) {}

  /** Apply every entry the feed has that this mirror has not applied yet. */
  catchUp(): void {
    for (const e of this.feed.entries) {
      if (e.seq <= this.applied) continue;
      if (e.seq !== this.applied + 1n) throw new Error(`mirror gap at ${this.applied + 1n}`);
      this.apply(e);
    }
  }

  private apply(e: FeedEntry): void {
    const res = executeQledger({ chainId: NET.chainId, rollupId: this.rollupId }, this.ledger, [
      { height: e.height, poster: e.poster, payload: e.payload },
    ]);
    for (const w of res.withdrawals) this.withdrawals.push({ ...w, seq: e.seq });
    this.applied = e.seq;
  }

  get appliedSeq(): bigint {
    return this.applied;
  }

  account(accountIdHex: string): { balance: bigint; nonce: bigint } {
    return this.ledger.get(bytes(accountIdHex));
  }
}
