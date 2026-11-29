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
export async function syncSoft(feed: InboxFeed, log?: { warn: (o: unknown, m: string) => void }): Promise<void> {
  try {
    await feed.sync();
  } catch (err: unknown) {
    const error = String((err as Error)?.message ?? err);
    lastSyncWarning = { at: new Date().toISOString(), error };
    log?.warn({ error, head: feed.head.toString() }, "feed sync soft-failed; serving the feed already authenticated");
  }
}
