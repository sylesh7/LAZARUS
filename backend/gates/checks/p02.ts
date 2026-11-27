import { EMPTY_INBOX_ACC } from "@qorechain/rdk";
import { NET } from "@lazarus/core/env";
import { fetchEntriesSafe, listQledgerRollups, makeRest } from "@lazarus/core/rest";
import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p02-rest-unit", title: "hoist + incremental search", kind: "unit", files: ["packages/core/test/rest.test.ts"] },
  {
    id: "p02-read-live-inbox",
    title: "read the first entries of a live qledger rollup through the robust client",
    kind: "read",
    run: async (ctx) => {
      const rest = makeRest();
      // D5: filter on the raw `execution_vm` field — the SDK's RollupView drops it.
      const candidates = await listQledgerRollups();
      if (candidates.length === 0) throw new Error("no active qledger-v1 rollup found to read");
      ctx.log(`${candidates.length} active qledger-v1 rollups on chain`);

      let read = 0;
      const tried: string[] = [];
      for (const q of candidates) {
        try {
          const inbox = await rest.getInbox(q.rollupId);
          if (inbox.headSequence < 1) {
            tried.push(`${q.rollupId}: empty inbox`);
            continue;
          }
          const to = Math.min(3, inbox.headSequence);
          const entries = await fetchEntriesSafe(rest, {
            chainId: NET.chainId,
            rollupId: q.rollupId,
            from: 0,
            to,
            accFrom: EMPTY_INBOX_ACC,
          });
          if (entries.length !== to) throw new Error(`got ${entries.length} entries, wanted ${to}`);
          ctx.log(`${q.rollupId}: read ${entries.length} entries; first poster ${entries[0].poster}, ${entries[0].payload.length} bytes`);
          read = entries.length;
          break;
        } catch (e) {
          tried.push(`${q.rollupId}: ${(e as Error).message}`);
        }
      }
      if (read === 0) throw new Error(`could not read any live qledger inbox:\n  ${tried.join("\n  ")}`);
    },
  },
];
