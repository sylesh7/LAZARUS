import type { Hex } from "viem";
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { uqorToQor } from "@lazarus/core/bytes";
const ID = "0x41e0c9c90b484e762bb35be889e4ccfa6edf8255dc1ca68ae62621dc21ab2fa0" as Hex;
const feed = new InboxFeed(undefined, "dwal2");
await feed.sync();
const m = new Mirror(feed);
m.catchUp();
const rs = feed.postsOf(ID).filter((e) => e.post?.kind === "RESURRECTION");
console.log(`researcher-3 resurrections: ${rs.length}`);
let total = 0n;
for (const e of rs.slice(-6)) {
  const b = e.post!.body;
  const oldB = m.account(String(b.oldWallet) as any).balance;
  const newB = m.account(String(b.newWallet) as any).balance;
  total += oldB;
  console.log(`  epoch ${String(b.newEpoch).padStart(2)}: old ${String(b.oldWallet).slice(0,12)}… = ${uqorToQor(oldB)}   new ${String(b.newWallet).slice(0,12)}… = ${uqorToQor(newB)}`);
}
console.log(`\nstranded in the last 6 old wallets: ${uqorToQor(total)}`);
