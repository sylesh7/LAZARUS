import { ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { receiptFor, verifyReceipt } from "@lazarus/core/receipts";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p16-receipt",
    title: "settlement receipt for the latest anchored batch verifies (all checks true)",
    kind: "read",
    run: async (ctx) => {
      const latest = await makeRest().getLatestBatch(ROLLUP_ID);
      const r = await receiptFor(latest.batchIndex);
      const v = await verifyReceipt(r);
      ctx.log(JSON.stringify(v.checks));
      if (!v.valid) throw new Error(`receipt invalid: ${v.reason}`);
      const tampered = { ...r, stateRoot: r.stateRoot.replace(/.$/, (c) => (c === "0" ? "1" : "0")) };
      const tv = await verifyReceipt(tampered);
      if (tv.valid) throw new Error("tampered receipt verified — STOP");
    },
  },
];
