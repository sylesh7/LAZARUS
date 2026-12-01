import { Mirror } from "@lazarus/core/mirror";
import type { InboxFeed } from "@lazarus/core/feed";

/**
 * The API's single qledger mirror.
 *
 * D40. `read.ts` and `voice.ts` each built their own, so this one process
 * replayed the whole inbox TWICE — two independent 44s catch-ups over the same
 * 3,361 entries, producing byte-identical state. The duplicate was invisible
 * because `voice.ts` never calls a method on it; it only passes it to
 * `summarize`, so searching for `mirror.` found nothing.
 *
 * A mirror is derived state keyed by (rollup, feed), so there is exactly one
 * correct instance per process. Making that a function rather than a `new` at
 * each use site is what stops a third from appearing.
 */
let instance: Mirror | undefined;

export function apiMirror(feed: InboxFeed): Mirror {
  // No `track`: nothing in the API reads `executed`, and computing it costs a
  // Merkle root per entry — two thirds of the replay.
  instance ??= new Mirror(feed, undefined, { name: "api" });
  return instance;
}
