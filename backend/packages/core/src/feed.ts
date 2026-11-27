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

/** In-order, accumulator-verified reader of a rollup inbox; persists to disk. */
export class InboxFeed {
  readonly entries: FeedEntry[] = [];
  private next = 1n; // sequence of the next entry to read
  private acc: Uint8Array | string = EMPTY_INBOX_ACC;
  private readonly file: string;
  private listeners: ((e: FeedEntry) => void)[] = [];

  constructor(readonly rollupId: string = ROLLUP_ID, name = "default") {
    this.file = join(stateDir("feed"), `${rollupId}-${name}.json`);
    const p = readJson<Persisted | null>(this.file, null);
    if (p) {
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

  /** Read everything new up to the chain's inbox head. Returns the new entries. */
  async sync(): Promise<FeedEntry[]> {
    const rest = makeRest();
    const inbox = await rest.getInbox(this.rollupId);
    const head = BigInt(inbox.headSequence);
    const fresh: FeedEntry[] = [];
    while (this.next <= head) {
      const from = this.next - 1n;
      const to = head - from > MAX_RANGE ? from + MAX_RANGE : head;
      const got: QledgerEntry[] = await fetchEntriesSafe(rest, { chainId: NET.chainId, rollupId: this.rollupId, from, to, accFrom: this.acc });
      if (BigInt(got.length) !== to - from) throw new Error(`feed: expected ${to - from} entries, got ${got.length}`);
      this.acc = qledgerAccumulate({ chainId: NET.chainId, rollupId: this.rollupId, from, accFrom: this.acc, entries: got });
      got.forEach((g, i) => {
        const e: FeedEntry = { seq: from + 1n + BigInt(i), height: BigInt(g.height), poster: g.poster, payload: g.payload, post: decodePost(g.payload) };
        this.entries.push(e);
        fresh.push(e);
      });
      this.next = to + 1n;
    }
    if (fresh.length) {
      this.persist();
      for (const e of fresh) for (const fn of this.listeners) fn(e);
    }
    return fresh;
  }

  private persist(): void {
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
