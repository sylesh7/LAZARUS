import { join } from "node:path";
import { account, readJson, stateDir, ROLLUP_ID } from "@lazarus/core/env";
import { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { postBytes, providerL2 } from "@lazarus/core/wallet";
import { makeRest } from "@lazarus/core/rest";
import { evidence } from "@lazarus/core/log";
import type { Check } from "../types.js";

const AMOUNT = 300_000n;

export const checks: Check[] = [
  {
    id: "p17-withdraw-post",
    title: "PROVIDER signs an L2 withdrawal of 0.3 QOR to its L1 address",
    kind: "paid",
    run: async () => {
      const prov = await account("PROVIDER");
      const p = providerL2();
      const feed = new InboxFeed(undefined, "gate");
      await feed.sync();
      const m = new Mirror(feed, undefined, { name: "gate" });
      m.catchUp();
      const { nonce, balance } = m.account(p.accountId);
      if (balance < AMOUNT) throw new Error(`provider L2 balance ${balance} < ${AMOUNT}; run Phase 14 first`);
      const l1Before = BigInt(await makeRest().getBalance(prov.cosmos));
      const r = await postBytes(prov, p.withdraw(nonce, prov.cosmos, AMOUNT));
      evidence("l2-withdraw-request", r.transactionHash, { recipient: prov.cosmos, amount: AMOUNT.toString() });
      return { tx: r.transactionHash, l1Before: l1Before.toString(), postedAt: Date.now() };
    },
    verify: async () => {},
  },
  {
    id: "p17-withdraw-paid",
    title: "…and the operator paid it after finality (PROVIDER L1 balance rose by 0.3 QOR minus fees)",
    kind: "read",
    run: async (ctx) => {
      const saved = readJson<any>(join(stateDir("gates"), "p17-withdraw-post.json"), null);
      if (!saved) throw new Error("run p17-withdraw-post first");
      const paid = readJson<Record<string, string>>(join(stateDir("operator"), `paid-${ROLLUP_ID}.json`), {});
      const prov = await account("PROVIDER");
      const now = BigInt(await makeRest().getBalance(prov.cosmos));
      const rose = now - BigInt(saved.l1Before);
      const mins = Math.round((Date.now() - Number(saved.postedAt)) / 60000);
      ctx.log(`${Object.keys(paid).length} withdrawals paid so far; provider L1 +${rose} uqor; ${mins} min since request`);
      if (rose < AMOUNT - 200_000n) throw new Error(`not paid yet (${mins} min elapsed; needs the 60-min window + one operator round)`);
    },
  },
];
