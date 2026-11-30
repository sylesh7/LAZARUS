/** Time a single feed sync in isolation, on a throwaway copy of the cache. */
import { InboxFeed } from "@lazarus/core/feed";
import { makeRest } from "@lazarus/core/rest";

const feed = new InboxFeed(undefined, "diag");
console.log(`cached head: ${feed.head}, ${feed.entries.length} entries`);
if (feed.stale) console.log(`STALE: ${feed.stale}`);

const rest = makeRest();
const t0 = Date.now();
const inbox = await rest.getInbox("lazarus-1");
console.log(`chain inbox headSequence: ${inbox.headSequence}  (${Date.now() - t0}ms)`);
console.log(`gap to read: ${BigInt(inbox.headSequence) - feed.head} entries`);

const t = Date.now();
const timer = setInterval(() => {
  console.log(`  ...${((Date.now() - t) / 1000).toFixed(0)}s  head now ${feed.head}`);
}, 5_000);
try {
  const fresh = await feed.sync();
  clearInterval(timer);
  console.log(`\nsync OK in ${((Date.now() - t) / 1000).toFixed(1)}s — ${fresh.length} fresh, head ${feed.head}`);
} catch (e) {
  clearInterval(timer);
  console.log(`\nsync THREW after ${((Date.now() - t) / 1000).toFixed(1)}s:\n  ${String((e as Error)?.message ?? e).slice(0, 400)}`);
}
process.exit(0);
