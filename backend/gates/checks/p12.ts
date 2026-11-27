import { account, ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p12-rollup-live",
    title: "lazarus-1 is active, qledger-v1, based; OPERATOR is creator and bonded",
    kind: "read",
    run: async (ctx) => {
      const rest = makeRest();
      const op = await account("OPERATOR");
      const r = await rest.getRollup(ROLLUP_ID);
      if (r.status !== "active") throw new Error(`status ${r.status}`);
      if (r.executionVm !== "qledger-v1" || r.sequencing !== "based") throw new Error(`vm=${r.executionVm} seq=${r.sequencing}`);
      if (r.creator !== op.cosmos) throw new Error("creator is not OPERATOR");
      const b = await rest.getSubmitterBond(ROLLUP_ID, op.cosmos);
      const p = await rest.getParams();
      if (BigInt(b.amount) < BigInt(p.minSubmitterBond ?? "1000000000")) throw new Error(`bond ${b.amount} below minimum`);
      ctx.log(`layer ${r.layerId}, window ${r.challengeWindowSec}s, challenge bond ${r.challengeBond}`);
    },
  },
];
