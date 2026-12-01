import { QLEDGER_DEPOSIT_POSTER_PREFIX, QledgerLedger, decodeQledgerTx, executeQledger, type QledgerWithdrawal } from "@qorechain/rdk";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { NET, ROLLUP_ID, readJson, stateDir, writeJson } from "./env.js";
import { bytes, hex } from "./bytes.js";
import type { FeedEntry, InboxFeed } from "./feed.js";

/** What a snapshot restores. `acctHash` ties it to the feed it was built from. */
interface Persisted {
  rollupId: string;
  appliedSeq: bigint;
  /** sha256 of the payload at `appliedSeq` — the feed-divergence guard. */
  tipPayloadHash: string;
  /** The ledger root at `appliedSeq`, so a corrupt account list is caught. */
  root: string;
  accounts: { id: string; balance: bigint; nonce: bigint }[];
  /** Stored as-is: writeJson's replacer round-trips bigint and Uint8Array. */
  withdrawals: (QledgerWithdrawal & { seq: bigint })[];
  executed: bigint[];
}

/** How often a snapshot is written. A snapshot is only worth what it saves. */
const PERSIST_EVERY_MS = Number(process.env.LZ_MIRROR_PERSIST_MS ?? 30_000);

const sha = (b: Uint8Array): string => createHash("sha256").update(b).digest("hex");

/**
 * The qledger state at the inbox HEAD, computed with the RDK's executor (the
 * same rules the chain re-runs in a fraud proof). Batches settle this state
 * later; the outcome of every entry is already fixed by inbox order (F12).
 *
 * D40. Replaying the inbox is the API's whole remaining cold start, and it was
 * paying for work nothing asked for. Two separate costs, both measured:
 *
 *   two root()/entry  37.2ms   ->  125s over 3,361 entries
 *   one root()/entry  23.8ms   ->   80s
 *   no root()         13.2ms   ->   44s
 *
 * `root()` rebuilds a Merkle tree over every account, and it was being called
 * TWICE per entry purely to answer "did this entry change anything" — which
 * only `executed` needs, and only the content service reads `executed`. The API
 * never touches it. So tracking is opt-in: two thirds of the replay was being
 * computed for a field with no reader in that process.
 *
 * The other 44s is `executeQledger` itself, which is the real work and cannot
 * be skipped — but it need not be REPEATED. The ledger is fully serializable
 * (`accounts()` out, `set()` back in), so the state is snapshotted next to the
 * feed cache and a restart resumes from `appliedSeq` instead of sequence 1.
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
   *
   * Only populated when the mirror is built with `track: true`. A process that
   * reads this must say so, or it will see an empty set rather than a wrong one.
   */
  readonly executed = new Set<bigint>();
  private applied = 0n;
  private readonly track: boolean;
  private readonly file?: string;
  private lastPersist = 0;
  /** Set when a snapshot was present but not usable; read once by callers that log. */
  stale?: string;

  /**
   * @param track  compute `executed`. Costs a Merkle root per entry; only the
   *               content service needs it.
   * @param name   snapshot file name. Omit to run without persistence — the
   *               hosts and the watchtower hold a mirror for seconds, and a
   *               snapshot would cost more to write than the replay it saves.
   */
  constructor(
    private readonly feed: InboxFeed,
    private readonly rollupId: string = ROLLUP_ID,
    opts: { track?: boolean; name?: string } = {},
  ) {
    this.track = opts.track ?? false;
    if (opts.name) {
      this.file = join(stateDir("mirror"), `${rollupId}-${opts.name}.json`);
      this.load();
    }
  }

  /**
   * Restore from a snapshot, or leave the mirror empty so `catchUp` replays.
   *
   * A snapshot is state WITHOUT its derivation, so it is only safe if it still
   * belongs to this feed. Two guards, and a snapshot that fails either is
   * discarded rather than repaired:
   *
   *  - `tipPayloadHash` must equal the hash of the feed's entry at
   *    `appliedSeq`. The inbox is append-only and accumulator-verified, so if
   *    the feed was rebuilt and diverged, that payload differs and the
   *    snapshot describes a state this feed never passed through.
   *  - `root` must equal the ledger root after restoring the accounts, which
   *    catches a truncated or corrupt account list. This is the one place a
   *    root() is worth paying for: once, instead of 3,361 times.
   */
  private load(): void {
    const p = readJson<Persisted | null>(this.file!, null);
    if (!p) return;
    if (p.rollupId !== this.rollupId) {
      this.stale = `mirror snapshot is for rollup ${p.rollupId}, not ${this.rollupId}; replaying`;
      return;
    }
    const seq = BigInt(p.appliedSeq);
    if (seq === 0n) return;
    if (seq > this.feed.head) {
      // The feed was rebuilt from scratch and has not caught up yet. Replaying
      // onto a state that is AHEAD of the feed would double-apply entries.
      this.stale = `mirror snapshot at ${seq} is ahead of the feed head ${this.feed.head}; replaying`;
      return;
    }
    const at = this.feed.entries.find((e) => e.seq === seq);
    if (!at || sha(at.payload) !== p.tipPayloadHash) {
      this.stale = `mirror snapshot at ${seq} does not match this feed; replaying`;
      return;
    }

    const restored = new QledgerLedger();
    for (const a of p.accounts) restored.set(bytes(a.id), BigInt(a.balance), BigInt(a.nonce));
    if (hex(restored.root()) !== p.root) {
      this.stale = `mirror snapshot at ${seq} did not reproduce its own root; replaying`;
      return;
    }

    for (const a of p.accounts) this.ledger.set(bytes(a.id), BigInt(a.balance), BigInt(a.nonce));
    for (const w of p.withdrawals) this.withdrawals.push(w);
    if (this.track) for (const s of p.executed) this.executed.add(BigInt(s));
    this.applied = seq;
  }

  /** Write the snapshot. Throttled; `force` is for shutdown. */
  persist(force = false): void {
    if (!this.file || this.applied === 0n) return;
    const now = Date.now();
    if (!force && now - this.lastPersist < PERSIST_EVERY_MS) return;
    const at = this.feed.entries.find((e) => e.seq === this.applied);
    if (!at) return;
    const p: Persisted = {
      rollupId: this.rollupId,
      appliedSeq: this.applied,
      tipPayloadHash: sha(at.payload),
      root: hex(this.ledger.root()),
      accounts: this.ledger.accounts().map((a) => ({ id: hex(a.id), balance: a.balance, nonce: a.nonce })),
      withdrawals: this.withdrawals,
      executed: this.track ? [...this.executed] : [],
    };
    writeJson(this.file, p);
    this.lastPersist = now;
  }

  /** Apply every entry the feed has that this mirror has not applied yet. */
  catchUp(): void {
    const before = this.applied;
    for (const e of this.feed.entries) {
      if (e.seq <= this.applied) continue;
      if (e.seq !== this.applied + 1n) throw new Error(`mirror gap at ${this.applied + 1n}`);
      this.apply(e);
    }
    if (this.applied !== before) this.persist();
  }

  private apply(e: FeedEntry): void {
    // executeQledger ignores anything that is neither a deposit nor a decodable qledger tx. Skip
    // those here: every call rebuilds a Merkle root, and almost every inbox entry is a heartbeat or
    // approval. They cannot change the ledger, so `executed` and the snapshot are unaffected.
    if (!e.poster.startsWith(QLEDGER_DEPOSIT_POSTER_PREFIX) && !decodeQledgerTx(e.payload)) {
      this.applied = e.seq;
      return;
    }
    // The root() pair exists only to populate `executed`. Skipping it when
    // nothing reads that field is two thirds of the replay cost.
    const before = this.track ? this.ledger.root() : undefined;
    const res = executeQledger({ chainId: NET.chainId, rollupId: this.rollupId }, this.ledger, [
      { height: e.height, poster: e.poster, payload: e.payload },
    ]);
    if (before) {
      const after = this.ledger.root();
      if (Buffer.compare(Buffer.from(before), Buffer.from(after)) !== 0) this.executed.add(e.seq);
    }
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
