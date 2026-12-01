import { RestClient, fetchQledgerEntries, type QledgerEntry } from "@qorechain/rdk";
import { getJson, politeFetch } from "./polite.js";
import { NET } from "./env.js";

const POST_TYPE = "/qorechain.rdk.v1.MsgPostRollupData";

/** Every MsgPostRollupData anywhere inside a message tree (any field, any depth ≤ 32). */
export function collectPosts(node: unknown, out: any[], depth = 0): void {
  if (!node || typeof node !== "object" || depth > 32) return;
  if (Array.isArray(node)) {
    for (const x of node) collectPosts(x, out, depth + 1);
    return;
  }
  const rec = node as Record<string, unknown>;
  if (rec["@type"] === POST_TYPE) out.push(rec);
  for (const v of Object.values(rec)) if (v && typeof v === "object") collectPosts(v, out, depth + 1);
}

/** Mutates one tx_response so posts hidden inside wrappers also appear at the top level. */
export function hoistWrappedPosts(tx: any): void {
  const messages = tx?.tx?.body?.messages;
  if (!Array.isArray(messages)) return;
  const top = new Set(messages);
  const found: any[] = [];
  for (const m of messages) if (m?.["@type"] !== POST_TYPE) collectPosts(m, found);
  for (const p of found) if (!top.has(p)) messages.push(p);
}

export type SearchFn = (query: string, opts?: { pageLimit?: number; maxPages?: number }) => Promise<any[]>;

interface QueryCache {
  txs: any[];
  seen: Set<string>;
  next: number;
  at: number;
}

/**
 * Tx searches are append-only. Fetch each query in full once, then only from the
 * last height seen (inclusive; de-duplicated by hash). Results are hoisted.
 */
export function incrementalSearch(search: SearchFn, freshMs = 2_000): SearchFn {
  const cache = new Map<string, QueryCache>();
  return async (query, opts) => {
    let c = cache.get(query);
    if (!c) {
      c = { txs: [], seen: new Set(), next: 0, at: 0 };
      cache.set(query, c);
    }
    if (Date.now() - c.at < freshMs) return c.txs.slice();
    const cap = (opts?.pageLimit ?? 100) * (opts?.maxPages ?? 50);
    for (;;) {
      const q = c.next > 0 ? `${query} AND tx.height>=${c.next}` : query;
      const fresh = await search(q, opts);
      let added = 0;
      for (const tx of Array.isArray(fresh) ? fresh : []) {
        const k = String(tx?.txhash ?? "");
        if (!k || c.seen.has(k)) continue;
        hoistWrappedPosts(tx);
        c.seen.add(k);
        c.txs.push(tx);
        added++;
        const h = Number(tx?.height ?? 0);
        if (h > c.next) c.next = h;
      }
      if (!Array.isArray(fresh) || fresh.length < cap || added === 0) break;
    }
    c.txs.sort((a, b) => Number(a.height) - Number(b.height));
    c.at = Date.now();
    return c.txs.slice();
  };
}

/** Patch a RestClient instance in place (idempotent). */
export function robust<T extends RestClient>(rest: T): T {
  const r = rest as any;
  if (r.__lazarusRobust) return rest;
  r.searchTxs = incrementalSearch(r.searchTxs.bind(rest));
  r.__lazarusRobust = true;
  return rest;
}

let shared: RestClient | undefined;
/** The process-wide robust REST client for Diana. */
export function makeRest(): RestClient {
  shared ??= robust(new RestClient(NET.rest, { fetch: politeFetch as any }));
  return shared;
}

/** One rollup as the REST route reports it, including the fields the SDK drops. */
export interface RawRollup {
  rollupId: string;
  executionVm: string;
  vmType: string;
  status: string;
  settlementMode: string;
  sequencing: string;
  creator: string;
  challengeWindowSec?: number;
}

/**
 * Rollups straight from `GET /qorechain/rdk/v1/rollups`.
 *
 * NOTE: `rest.getRollup()` / `rest.listRollups()` work fine for this —
 * `RollupView` does carry `executionVm` and `sequencing` (verified live). These
 * raw helpers exist for two narrower reasons:
 *   - `rollupIdTaken()` needs to see rollups of ANY status, including ones the
 *     typed view would still return but that we only care about by id (P12);
 *   - reading the record exactly as the node serves it is useful when a field
 *     the SDK does not model yet matters.
 * Beware `vm_type`: it is the string "custom" for every rollup on Diana, so it
 * is NOT the qledger discriminator. `execution_vm` is.
 */
export async function listRawRollups(): Promise<RawRollup[]> {
  const { status, body } = await getJson<any>(`${NET.rest}/qorechain/rdk/v1/rollups`);
  if (status !== 200) throw new Error(`GET /rollups → HTTP ${status}`);
  const rows: any[] = body?.rollups ?? [];
  return rows.map((r) => ({
    rollupId: String(r.rollup_id ?? ""),
    executionVm: String(r.execution_vm ?? ""),
    vmType: String(r.vm_type ?? ""),
    status: String(r.status ?? ""),
    settlementMode: String(r.settlement_mode ?? ""),
    sequencing: String(r.sequencing ?? ""),
    creator: String(r.creator ?? ""),
    challengeWindowSec: r.challenge_window_sec === undefined ? undefined : Number(r.challenge_window_sec),
  }));
}

/** Active `qledger-v1` rollups. */
export async function listQledgerRollups(): Promise<RawRollup[]> {
  return (await listRawRollups()).filter((r) => r.executionVm === "qledger-v1" && r.status === "active");
}

/** True when `rollupId` is already taken on chain (any status). Phase 12 needs this. */
export async function rollupIdTaken(rollupId: string): Promise<boolean> {
  return (await listRawRollups()).some((r) => r.rollupId === rollupId);
}

/**
 * Errors that mean "this range cannot be authenticated ON ITS OWN", not "the
 * data is wrong".
 *
 * D27: the accumulator-mismatch message belongs here too. Posted data is
 * pruned after the chain's retention window, so as the chain advances, older
 * inbox entries stop being readable — and the chain reports that as
 *   "the entries read back for lazarus-1 do not match the chain's inbox
 *    accumulator at 960"
 * rather than as a 404. The old regex only matched the 404 and the "no longer
 * holds" wording, so the recovery below never ran for by far the most common
 * form, and /v1/agents returned 500 intermittently — more often over time, as
 * more history aged out. Reading on to the head fixes it for the same reason it
 * fixes a pruned record: the accumulator is a hash chain, so the head's
 * accumulator authenticates every earlier entry.
 */
const UNVERIFIABLE_RANGE = /no longer holds the accumulator|posted_data\/\S+ failed: 404|do not match the chain's inbox accumulator/;

/**
 * `fetchQledgerEntries` that survives a range it cannot authenticate on its
 * own: read on PAST it — the accumulator is a hash chain, so a later
 * accumulator authenticates every earlier entry — and return only the range
 * asked for.
 *
 * D28: the inbox is unverifiable at BOTH ends — old entries have had their
 * posted data pruned, the newest have not settled into the node's transaction
 * index — so this recovery can itself fail when the tip is unsettled. Retrying
 * with progressively older heads was tried and rejected: it costs a full range
 * fetch per attempt and made API startup so slow it never bound its port. A
 * momentarily unreadable chain is handled where it belongs instead, in the read
 * API (`syncSoft`), which serves the feed it already has rather than failing
 * the request.
 */
export async function fetchEntriesSafe(
  rest: RestClient,
  input: { chainId: string; rollupId: string; from: bigint | number; to: bigint | number; accFrom: Uint8Array | string },
): Promise<QledgerEntry[]> {
  try {
    return await fetchQledgerEntries(rest, input);
  } catch (err) {
    if (!UNVERIFIABLE_RANGE.test(String((err as Error)?.message ?? err))) throw err;
    const head = BigInt((await rest.getInbox(input.rollupId)).headSequence);
    const to = BigInt(input.to);
    if (head <= to) throw err;
    const all = await fetchQledgerEntries(rest, { ...input, to: head });
    return all.slice(0, Number(to - BigInt(input.from)));
  }
}
