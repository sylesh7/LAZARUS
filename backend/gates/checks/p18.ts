import { loadPeers } from "@lazarus/core/peers";
import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p18-blobs-unit", title: "blob store", kind: "unit", files: ["services/host/test/blobs.test.ts"] },
  {
    id: "p18-hosts-up",
    title: "local hosts A–C answer /status (start them with: pnpm hosts:local)",
    kind: "read",
    run: async (ctx) => {
      const peers = loadPeers();
      for (const r of ["HOST_A", "HOST_B", "HOST_C"] as const) {
        const s = await fetch(`${peers[r].url}/status`).then((x) => x.json());
        ctx.log(`${r}: inbox head ${s.inboxHead}, tip ${s.tip}`);
      }
    },
  },
];
