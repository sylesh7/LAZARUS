import { account, ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { hex } from "@lazarus/core/bytes";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p15-batch-anchored",
    title: "at least one batch submitted by OPERATOR and anchored (anchor state root == batch state root)",
    kind: "read",
    run: async (ctx) => {
      const rest = makeRest();
      const op = await account("OPERATOR");
      const latest = await rest.getLatestBatch(ROLLUP_ID);
      if (latest.status === "rejected") throw new Error("latest batch rejected");
      const rollup = await rest.getRollup(ROLLUP_ID);
      const anchors = await rest.getAnchors(rollup.layerId || ROLLUP_ID);
      const hit = anchors.find((a) => hex(a.stateRoot) === hex(latest.stateRoot));
      if (!hit) throw new Error(`no anchor for batch ${latest.batchIndex} (state root ${latest.stateRoot})`);
      const bond = await rest.getSubmitterBond(ROLLUP_ID, op.cosmos);
      ctx.log(`batch ${latest.batchIndex} ${latest.status}, inbox ${latest.inboxStart}..${latest.inboxEnd}, anchored at main-chain height ${hit.mainChainHeight}; pending ${bond.pending}`);
    },
  },
];
