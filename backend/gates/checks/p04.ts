import { account } from "@lazarus/core/env";
import { closeWindow, openWindow, windowStatus } from "@lazarus/core/evm";
import { evidence } from "@lazarus/core/log";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p04-window-roundtrip",
    title: "OPERATOR opens a small native-only window, reads it, closes it",
    kind: "paid",
    run: async (ctx) => {
      const op = await account("OPERATOR");
      const opened = await openWindow(op, { blocks: 50, maxTxs: 1, maxValueUqor: 1_000_000n });
      const st = await windowStatus(op);
      if (!st.found || !st.live) throw new Error("window not live after opening");
      ctx.log(`live: ${st.remainingBlocks} blocks, ${st.remainingTxs} txs, ${st.remainingValue} uqor`);
      const closed = await closeWindow(op);
      if (closed) evidence("evm-window-close", closed, {});
      const after = await windowStatus(op);
      if (after.found && after.live) throw new Error("window still live after closing");
      return { opened, closed };
    },
    verify: async () => {
      // read-only: the status endpoint answers for OPERATOR
      await windowStatus(await account("OPERATOR"));
    },
  },
];
