import { EMPTY_INBOX_ACC, qledgerAccumulate, type QledgerEntry } from "@qorechain/rdk";
import { join } from "node:path";
import { NET, ROLLUP_ID, readJson, stateDir, writeJson } from "./env.js";
import { fetchEntriesSafe, makeRest } from "./rest.js";
import { decodePost, type Post } from "./codec.js";
import { bytes, hex } from "./bytes.js";

export interface FeedEntry {
  seq: bigint;
  height: bigint;
  poster: string; // qor1… or "deposit:qor1…"
  payload: Uint8Array;
  post?: Post; // decoded when it is a LAZARUS post
}

interface Persisted {
  next: bigint;
  acc: string;
  entries: { seq: bigint; height: bigint; poster: string; payload: string }[];
}

const MAX_RANGE = 64n;

/**
 * The chain's own words when the entries it serves for a range do not hash to
 * the inbox accumulator it holds at the end of that range.
 */
const ACC_MISMATCH = /do not match the chain's inbox accumulator/;

/**
 * The two ways the newest inbox entries fail while they are still settling. The
 * chain reports an unindexed entry differently from one whose payload it cannot
 * yet hash back to its accumulator, and BOTH mean "ask again in a moment":
 *   "...do not match the chain's inbox accumulator at 2418"
 *   "inbox entry 2465 of rollup lazarus-1 was not found in the node's
 *    transaction index"
 * Only the first was handled at first, so the tip still 500'd through the
 * second. Unlike `ACC_MISMATCH` this must NOT trigger a cache rebuild — an
 * unindexed tip says nothing about the cache.
 */
const UNSETTLED_TIP = /do not match the chain's inbox accumulator|was not found in the node's transaction index/;

/**
 * How close to the inbox head a mismatch is treated as "not settled yet"
 * rather than as corruption. A post is in the chain's 20-block fresh zone for a
 * while after inclusion, and its posted-data record is not consistently
 * readable the instant the head advances.
 */
const SETTLE_MARGIN = 8n;

/** How often the feed cache is written to disk. See `persist`. */
const PERSIST_EVERY_MS = Number(process.env.LZ_FEED_PERSIST_MS ?? 60_000);

/** In-order, accumulator-verified reader of a rollup inbox; persists to disk. */
export class InboxFeed {
  readonly entries: FeedEntry[] = [];
  private next = 1n; // sequence of the next entry to read
  private acc: Uint8Array | string = EMPTY_INBOX_ACC;
  private readonly file: string;
  private listeners: ((e: FeedEntry) => void)[] = [];
  /** Set when the persisted cache was discarded on load; read once by callers that log. */
  stale?: string;
  private healed = false;
  private rebuilding = false;
  private lastPersist = 0;
  /**
   * The `next` already on disk. A cache is only ever replaced by one that has
   * read AT LEAST as far. See `persist`.
   */
  private persistedNext = 0n;
  /** The sync currently running, if any. See `sync`. */
  private inFlight?: Promise<FeedEntry[]>;

  /**
   * Drop everything and read the inbox again from sequence 1. The accumulator
   * chain starts at `EMPTY_INBOX_ACC`, so a full re-read is always verifiable
   * even when a cached midpoint is not.
   */
  private reset(): void {
    this.entries.length = 0;
    this.next = 1n;
    this.acc = EMPTY_INBOX_ACC;
  }

  constructor(readonly rollupId: string = ROLLUP_ID, name = "default") {
    this.file = join(stateDir("feed"), `${rollupId}-${name}.json`);
    const p = readJson<Persisted | null>(this.file, null);
    // D25: the cache is three fields that must agree — `entries` holds exactly
    // sequences 1..next-1, and `acc` is the accumulator AT next-1. A file where
    // they disagree cannot be repaired by reading forward: every subsequent
    // range is authenticated against the wrong `acc`, so the chain rejects it
    // and `sync()` throws for ever. We saw `next: 2414` with 2417 entries, and
    // because the state is persisted, restarting the API did not clear it —
    // /v1/agents, /v1/voice and everything else that syncs returned 500
    // indefinitely while a fresh feed read all 2,426 entries happily.
    // Writes are atomic (temp + rename), so this is not a torn file; two API
    // processes briefly sharing the scope across a restart is the likely cause.
    // Either way an inconsistent cache is discarded, not trusted.
    if (p && BigInt(p.entries.length) !== p.next - 1n) {
      this.stale = `feed cache ${this.file} was inconsistent (next ${p.next}, ${p.entries.length} entries) and was rebuilt`;
      // Rebuilding is recovery, so the first sync must be SILENT. Returning the
      // whole inbox as "fresh" would make every listener treat thousands of
      // historical posts as news: `events.ts` narrates each one into the live
      // stream AND calls `report()`, which posts an on-chain INCIDENT per
      // resurrection — ~55 of them here, about 5.5 QOR and 55 LLM calls, for
      // events that happened yesterday.
      this.rebuilding = true;
    } else if (p) {
      this.persistedNext = p.next;
      this.next = p.next;
      this.acc = p.acc;
      for (const e of p.entries) {
        const payload = bytes(e.payload);
        this.entries.push({ seq: e.seq, height: e.height, poster: e.poster, payload, post: decodePost(payload) });
      }
    }
  }

  onEntry(fn: (e: FeedEntry) => void): void {
    this.listeners.push(fn);
    for (const e of this.entries) fn(e);
  }

  get head(): bigint {
    return this.next - 1n;
  }

  /**
   * Read everything new up to the chain's inbox head. Returns the new entries.
   *
   * On an accumulator mismatch that is NOT the settling tip (D24), the cached
   * midpoint cannot be trusted, so the feed rebuilds itself from sequence 1 and
   * retries ONCE — a corrupt cache must not be able to break reads permanently
   * (D25). The rebuild deliberately returns no "fresh" entries and fires no
   * listeners: re-reading the whole inbox is recovery, not news, and narrating
   * thousands of historical posts into the live event stream would be worse
   * than the fault it is recovering from.
   */
  async sync(): Promise<FeedEntry[]> {
    // D42: ONE sync at a time, and everyone else joins it.
    //
    // This class keeps three fields that must agree — `entries`, `next` and
    // `acc`, the accumulator AT next-1 — and `syncOnce` advances all three as
    // it reads. It was never reentrant, and the API called it from two places
    // at once: the events loop every 3 seconds (events.ts) and `syncSoft` on
    // the startup warm-up and on reads. Two interleaved syncs append to
    // `entries` while both advance `next`, so the three fields drift apart.
    //
    // Every feed symptom chased this evening comes from that:
    //   - the cache with `next: 2414` and 2417 entries (D25). That was blamed
    //     on two API PROCESSES sharing a scope across a restart; it is two
    //     calls inside ONE process, which is why it kept happening.
    //   - the accumulator mismatch that followed, since every later range is
    //     authenticated against the wrong `acc`.
    //   - the self-heal rebuild that mismatch triggers, which then overwrote a
    //     complete 3,444-entry cache with a 64-entry one (D41).
    //   - and finally a sync that simply stopped: 13 REST calls, then silence
    //     at 0% CPU, with `feed ready` never logged.
    //
    // A joiner gets the same `fresh` array, which is what it wants: the entries
    // ARE new to it, and they are returned exactly once because only one sync
    // produced them.
    if (this.inFlight) return await this.inFlight;
    this.inFlight = this.syncExclusive();
    try {
      return await this.inFlight;
    } finally {
      this.inFlight = undefined;
    }
  }

  private async syncExclusive(): Promise<FeedEntry[]> {
    if (this.rebuilding) {
      this.rebuilding = false;
      return await this.quietly();
    }
    try {
      return await this.syncOnce();
    } catch (err) {
      const mismatch = ACC_MISMATCH.test(String((err as Error)?.message ?? err));
      if (!mismatch || this.healed) throw err;
      this.healed = true;
      this.stale = `feed ${this.file} could not authenticate from its cache (${String((err as Error)?.message ?? err)}); rebuilt from sequence 1`;
      this.reset();
      return await this.quietly();
    }
  }

  /** Re-read the inbox without firing listeners or reporting anything as new. */
  private async quietly(): Promise<FeedEntry[]> {
    const quiet = this.listeners;
    this.listeners = [];
    try {
      await this.syncOnce();
    } finally {
      this.listeners = quiet;
    }
    return [];
  }

  private async syncOnce(): Promise<FeedEntry[]> {
    const rest = makeRest();
    const inbox = await rest.getInbox(this.rollupId);
    const head = BigInt(inbox.headSequence);
    const fresh: FeedEntry[] = [];
    while (this.next <= head) {
      const from = this.next - 1n;
      let to = head - from > MAX_RANGE ? from + MAX_RANGE : head;

      // D24: reading right up to the head fails while the agents are alive.
      // `fetchQledgerEntries` authenticates every entry against the chain's
      // inbox accumulator, and the newest sequences are not consistently
      // readable the moment the head advances — the posted-data record is still
      // settling. The API therefore threw
      //   "the entries read back for lazarus-1 do not match the chain's inbox
      //    accumulator at 2418"
      // on /v1/agents, /v1/voice and anything else that syncs the feed, with
      // the sequence climbing each call because it was always the tip. That
      // means the console broke precisely WHEN the demo was working: busy
      // hosts, moving head.
      //
      // The accumulator is a hash chain, so a shorter range is still fully
      // authenticated — we may not skip an entry, but we may stop early. Walk
      // `to` back towards `from` until the chain can authenticate what it
      // serves, ingest that verified prefix, and leave the tip for the next
      // sync. A mismatch far below the head is NOT a settling artefact, so it
      // is still raised rather than hidden.
      let got: QledgerEntry[] | undefined;
      for (;;) {
        try {
          got = await fetchEntriesSafe(rest, { chainId: NET.chainId, rollupId: this.rollupId, from, to, accFrom: this.acc });
          break;
        } catch (err) {
          const settling = UNSETTLED_TIP.test(String((err as Error)?.message ?? err)) && to > head - SETTLE_MARGIN;
          if (!settling) throw err;
          if (to <= from + 1n) {
            // Not even one more entry is readable yet. Stop cleanly; the next
            // sync picks it up. `next`/`acc` are untouched, so nothing is
            // skipped and nothing unverified is accepted.
            if (fresh.length) {
              this.persist();
              for (const e of fresh) for (const fn of this.listeners) fn(e);
            }
            return fresh;
          }
          to -= 1n;
        }
      }
      if (BigInt(got.length) !== to - from) throw new Error(`feed: expected ${to - from} entries, got ${got.length}`);
      this.acc = qledgerAccumulate({ chainId: NET.chainId, rollupId: this.rollupId, from, accFrom: this.acc, entries: got });
      got.forEach((g, i) => {
        const e: FeedEntry = { seq: from + 1n + BigInt(i), height: BigInt(g.height), poster: g.poster, payload: g.payload, post: decodePost(g.payload) };
        this.entries.push(e);
        fresh.push(e);
      });
      this.next = to + 1n;
      // D38: checkpoint progress as we go. A cold rebuild takes minutes, and
      // persisting only at the END meant a service stopped part-way through
      // lost every entry it had read and started from zero next time. The
      // throttle inside `persist` keeps this to roughly once a minute, so the
      // 17 MB write stays off the hot path while the work becomes durable.
      this.persist();
    }
    if (fresh.length) {
      this.persist();
      for (const e of fresh) for (const fn of this.listeners) fn(e);
    }
    return fresh;
  }

  /**
   * D31: persisting rewrites the WHOLE feed — 15 MB here, because every
   * heartbeat carries a 4,627-byte ML-DSA signature — with a synchronous
   * writeFileSync. Agents heartbeat constantly, so there are almost always
   * fresh entries, and the API's 3-second events loop was therefore blocking
   * its own event loop on a 15 MB write every 3 seconds. Requests queued behind
   * it until they timed out.
   *
   * The file is only a CACHE: everything in it is re-readable from the chain,
   * and the accumulator makes a short replay cheap. So it is written at most
   * once a minute. Losing the last minute of it costs a slightly longer sync on
   * the next start, nothing more.
   */
  /** Write the cache now, ignoring the throttle. Call before exiting. */
  save(): void {
    this.persist(true);
  }

  private persist(force = false): void {
    // D41: NEVER replace a cache with one that has read less of the inbox.
    //
    // This is what made the console slow over and over, and it destroyed the
    // thing that was supposed to prevent it. `sync()` self-heals an
    // unauthenticatable cache by resetting to sequence 1 and re-reading — fine
    // in itself — but the rebuild then checkpoints its progress (D38) and
    // `save()` runs on shutdown, so a feed 64 entries into a rebuild wrote
    // itself over a COMPLETE 3,444-entry cache. Measured on disk: every other
    // service held 19MB/3,444 entries while the API's had collapsed to
    // 348KB/64. The next start then had nothing to resume from and replayed
    // the whole chain — minutes of CPU, which is what was cooking the laptop.
    //
    // The guard is not "don't persist during a rebuild": a rebuild that gets
    // further than the file SHOULD win, and a genuinely corrupt cache is
    // discarded at load, which sets `persistedNext` to 0 and lets anything
    // replace it. The rule is only that progress must not go backwards.
    //
    // It applies to `force` too. Shutdown is exactly when the damage happened:
    // the partial rebuild was saved deliberately, by the code meant to protect
    // the cache.
    if (this.next < this.persistedNext) return;
    const now = Date.now();
    if (!force && now - this.lastPersist < PERSIST_EVERY_MS) return;
    this.lastPersist = now;
    this.persistedNext = this.next;
    writeJson(this.file, {
      next: this.next,
      acc: typeof this.acc === "string" ? this.acc : hex(this.acc),
      entries: this.entries.map((e) => ({ seq: e.seq, height: e.height, poster: e.poster, payload: hex(e.payload) })),
    } satisfies Persisted);
  }

  /** LAZARUS posts of one agent (any kind), in order. */
  postsOf(agentId: string): FeedEntry[] {
    const id = agentId.toLowerCase();
    return this.entries.filter((e) => e.post && String(e.post.body.agentId).toLowerCase() === id);
  }

  /** Raw entries in the closed range [fromSeq, toSeq]. */
  range(fromSeq: bigint, toSeq: bigint): FeedEntry[] {
    return this.entries.filter((e) => e.seq >= fromSeq && e.seq <= toSeq);
  }
}
