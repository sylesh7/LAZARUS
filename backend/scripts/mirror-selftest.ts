/**
 * Does a restored mirror snapshot equal a full inbox replay?
 *
 * The API now trusts a snapshot instead of replaying 3,361 entries, and the
 * snapshot decides the wallet balances the console shows. So it is checked
 * against the full replay it replaces, on the real feed, before being trusted:
 *
 *   A  full replay, executed-tracking ON   (the previous behaviour, reference)
 *   B  full replay, tracking OFF           (what the API now does)
 *   D  restored from a snapshot            (what the API now does on restart)
 *
 * B must equal A on every ledger field - tracking only adds `executed`.
 * D must equal A on every field, including `executed`.
 *
 *   pnpm mirror:selftest
 */
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { hex } from "@lazarus/core/bytes";

// Read-only on the API's cache: this never calls sync() or save().
const feed = new InboxFeed(undefined, "api");
console.log(`feed head ${feed.head}, ${feed.entries.length} entries\n`);
if (feed.entries.length === 0) {
  console.log("feed cache is empty - start the api once, then re-run");
  process.exit(1);
}

const fingerprint = (m: Mirror) => ({
  root: hex(m.ledger.root()),
  applied: m.appliedSeq.toString(),
  accounts: m.ledger.accounts().map((a) => `${hex(a.id)}:${a.balance}:${a.nonce}`).join("|"),
  withdrawals: String(m.withdrawals.length),
  executed: [...m.executed].map(String).sort().join(","),
});

let t = Date.now();
const A = new Mirror(feed, undefined, { track: true });
A.catchUp();
const tA = Date.now() - t;
const fA = fingerprint(A);

t = Date.now();
const B = new Mirror(feed, undefined, {});
B.catchUp();
const tB = Date.now() - t;
const fB = fingerprint(B);

// C writes the snapshot; D is a fresh mirror that must restore from it.
const C = new Mirror(feed, undefined, { track: true, name: "selftest" });
C.catchUp();
C.persist(true);

t = Date.now();
const D = new Mirror(feed, undefined, { track: true, name: "selftest" });
D.catchUp();
const tD = Date.now() - t;
const fD = fingerprint(D);

console.log(`A full replay, track on   ${(tA / 1000).toFixed(1)}s`);
console.log(`B full replay, track off  ${(tB / 1000).toFixed(1)}s`);
console.log(`D restored from snapshot  ${(tD / 1000).toFixed(2)}s`);
if (D.stale) console.log(`\nD rejected the snapshot: ${D.stale}`);

let bad = 0;
const eq = (name: string, got: string, want: string) => {
  if (got === want) return console.log(`  ok    ${name}`);
  bad++;
  console.log(`  FAIL  ${name}\n          got  ${got.slice(0, 110)}\n          want ${want.slice(0, 110)}`);
};

console.log("\nB (tracking off) vs A - the ledger must be untouched:");
eq("state root", fB.root, fA.root);
eq("appliedSeq", fB.applied, fA.applied);
eq("accounts", fB.accounts, fA.accounts);
eq("withdrawals", fB.withdrawals, fA.withdrawals);
eq("executed is empty when untracked", fB.executed, "");

console.log("\nD (restored from snapshot) vs A (full replay):");
eq("state root", fD.root, fA.root);
eq("appliedSeq", fD.applied, fA.applied);
eq("accounts", fD.accounts, fA.accounts);
eq("withdrawals", fD.withdrawals, fA.withdrawals);
eq("executed", fD.executed, fA.executed);

console.log(bad === 0 ? "\nALL CHECKS PASSED" : `\n${bad} CHECK(S) FAILED`);
process.exit(bad === 0 ? 0 : 1);
