import { QLEDGER_DEPOSIT_POSTER_PREFIX, QledgerLedger, decodeQledgerTx, executeQledger, type QledgerWithdrawal } from "@qorechain/rdk";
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
  /**
   * Inbox sequences whose entry actually CHANGED the ledger. A transfer,
   * withdrawal or deposit that executes moves the state root; a no-op (stale
   * nonce, insufficient balance, a non-LAZARUS payload) leaves it equal. Even a
   * self-transfer bumps the nonce, so it counts. The content service uses this
   * to refuse a payment that was posted but never executed.
   */
  readonly executed = new Set<bigint>();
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
    // executeQledger ignores anything that is neither a deposit nor a decodable qledger tx. Skip
    // those here: each call computes the state root three times, and almost every inbox entry is
    // a heartbeat or approval, so replaying them froze every service for minutes at startup.
    if (!e.poster.startsWith(QLEDGER_DEPOSIT_POSTER_PREFIX) && !decodeQledgerTx(e.payload)) {
      this.applied = e.seq;
      return;
    }
    const before = this.ledger.root();
    const res = executeQledger({ chainId: NET.chainId, rollupId: this.rollupId }, this.ledger, [
      { height: e.height, poster: e.poster, payload: e.payload },
    ]);
    const after = this.ledger.root();
    if (Buffer.compare(Buffer.from(before), Buffer.from(after)) !== 0) this.executed.add(e.seq);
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
