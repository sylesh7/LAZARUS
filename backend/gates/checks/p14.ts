import { account } from "@lazarus/core/env";
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { L2Key, deposit, postBytes, providerL2 } from "@lazarus/core/wallet";
import { evidence } from "@lazarus/core/log";
import { createHash } from "node:crypto";
import type { Check } from "../types.js";

const testWallet = () => new L2Key(new Uint8Array(createHash("sha256").update("lazarus/p14-test-wallet").digest()));

async function waitMirror(pred: (m: Mirror) => boolean): Promise<Mirror> {
  for (let i = 0; i < 30; i++) {
    const feed = new InboxFeed(undefined, "gate");
    await feed.sync();
    const m = new Mirror(feed, undefined, { name: "gate" });
    m.catchUp();
    if (pred(m)) return m;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("mirror did not reach the expected state in 90 s");
}

export const checks: Check[] = [
  {
    id: "p14-deposit-transfer",
    title: "deposit 2 QOR to a test L2 wallet, transfer 0.5 QOR to PROVIDER L2, see both in the Mirror",
    kind: "paid",
    run: async (ctx) => {
      const op = await account("OPERATOR");
      const w = testWallet();
      const p = providerL2();
      const d = await deposit(op, w.accountId, 2_000_000n);
      evidence("deposit", d.transactionHash, { account: w.accountId, amount: "2000000" });
      let m = await waitMirror((x) => x.account(w.accountId).balance >= 2_000_000n);
      const nonce = m.account(w.accountId).nonce;
      const before = m.account(p.accountId).balance;
      const t = await postBytes(op, w.transfer(nonce, p.accountId, 500_000n));
      evidence("l2-transfer", t.transactionHash, { from: w.accountId, to: p.accountId, amount: "500000" });
      m = await waitMirror((x) => x.account(p.accountId).balance >= before + 500_000n);
      ctx.log(`test wallet ${m.account(w.accountId).balance} (nonce ${m.account(w.accountId).nonce}); provider ${m.account(p.accountId).balance}`);
      return { deposit: d.transactionHash, transfer: t.transactionHash, provider: p.accountId };
    },
    /**
     * D9: the doc's verify asserted `provider L2 balance >= 500_000`, which
     * Phase 17 then PERMANENTLY breaks by withdrawing 300_000 of it. Because
     * gates are cumulative, that would turn every gate from 17 to 34 red for
     * good. Assert monotone, immutable facts instead: an account's nonce only
     * ever increases, so a nonce >= 1 on the test wallet proves the transfer
     * executed, no matter what is spent afterwards.
     */
    verify: async () => {
      const w = testWallet();
      const p = providerL2();
      const m = await waitMirror((x) => x.account(w.accountId).nonce >= 1n);
      const prov = m.account(p.accountId);
      if (prov.balance === 0n && prov.nonce === 0n) throw new Error("provider L2 account never received the transfer");
    },
  },
];
