import type { InboxFeed } from "@lazarus/core/feed";

/** The last soft-sync failure, surfaced by `/health` so a stale console is visible. */
export let lastSyncWarning: { at: string; error: string } | undefined;

/**
 * Sync the feed for a READ, and never fail the request because the chain was
 * momentarily unreadable.
 *
 * D29. The inbox cannot be authenticated at either end: old entries have had
 * their posted data pruned, and the newest have not settled into the node's
 * transaction index. `InboxFeed.sync()` is deliberately strict about that —
 * the accumulator is the feed's authentication chain, and a reader that
 * silently accepted an unverifiable range would be worse than one that stops.
 * But strictness belongs to the feed, not to every HTTP handler: the console
 * was returning 500 on `/v1/agents`, `/v1/voice` and anything else that syncs,
 * *because the agents were alive and posting*. The demo broke precisely when it
 * was working.
 *
 * So a read serves the feed it already has — entries it HAS authenticated, just
 * possibly a few seconds old — and records why it could not advance. The next
 * request tries again. Nothing unverified is ever shown.
 *
 * **Not for writes.** Anything that signs or posts (owner actions, agent
 * creation) must keep calling `feed.sync()` directly: those read the owner
 * nonce and the latest checkpoint out of the feed, and acting on a stale view
 * would post a duplicate nonce or rewind from the wrong checkpoint. A read that
 * is seconds behind is harmless; a write that is seconds behind is not.
 */
/** Minimum gap between real syncs. The events loop already polls every 3s. */
const SYNC_TTL_MS = Number(process.env.LZ_API_SYNC_TTL_MS ?? 2_500);

let lastSyncAt = 0;
let inFlight: Promise<void> | undefined;

export async function syncSoft(feed: InboxFeed, log?: { warn: (o: unknown, m: string) => void }): Promise<void> {
  // D31: every read used to force a full `feed.sync()`, and a sync rewrites the
  // ENTIRE persisted feed with a synchronous writeFileSync — 15 MB here, since
  // each heartbeat carries a 4,627-byte ML-DSA signature. That blocks Node's
  // event loop, so concurrent requests queue behind it: /v1/config and
  // /v1/agents timed out at 60s while /v1/metrics, which never syncs, answered
  // in 6s. No page in the console could load.
  //
  // A read does not need its own sync. One shared, throttled sync keeps the
  // feed fresh for everyone, and concurrent callers await the SAME promise
  // rather than starting another. Outside the window a read is served straight
  // from the feed already in memory.
  const now = Date.now();
  // D36: do NOT await a sync that is already running. A read joining it waits
  // for the whole thing — which, on a cold feed, is thousands of inbox entries
  // over REST. That is exactly the block that binding the port early was meant
  // to remove: :7300 came up in 4s and then every request hung for 90s anyway.
  // A read serves what the feed has already authenticated; the sync fills in
  // behind it.
  if (inFlight) return;
  if (now - lastSyncAt < SYNC_TTL_MS) return;

  inFlight = (async () => {
    try {
      await feed.sync();
    } catch (err: unknown) {
      const error = String((err as Error)?.message ?? err);
      lastSyncWarning = { at: new Date().toISOString(), error };
      log?.warn({ error, head: feed.head.toString() }, "feed sync soft-failed; serving the feed already authenticated");
    } finally {
      lastSyncAt = Date.now();
      inFlight = undefined;
    }
  })();
  return inFlight;
}
