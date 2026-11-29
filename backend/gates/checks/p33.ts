import { HOST_ROLES } from "@lazarus/core/env";
import { loadPeers } from "@lazarus/core/peers";
import { floorFor } from "@lazarus/core/budget";
import { account } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { uqorToQor } from "@lazarus/core/bytes";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p33-topology",
    title: "all five hosts answer /status from this machine; D and E are on a different host than A",
    kind: "read",
    run: async (ctx) => {
      const peers = loadPeers() as any;
      const hosts: Record<string, string> = {};
      for (const r of HOST_ROLES) {
        const s = await fetch(`${peers[r].url}/status`, {
          headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN ?? "" },
          signal: AbortSignal.timeout(4_000),
        })
          .then((x) => x.json() as any)
          .catch(() => {
            throw new Error(`${r} did not answer on ${peers[r].url}`);
          });
        if (s.role !== r) throw new Error(`${r} answered as ${s.role}`);
        hosts[r] = new URL(peers[r].url).hostname;
      }
      if (hosts.HOST_D === hosts.HOST_A || hosts.HOST_E === hosts.HOST_A) {
        throw new Error(`no geographic separation: D/E share a host with A (${hosts.HOST_A})`);
      }
      ctx.log(JSON.stringify(hosts));
    },
  },
  {
    id: "p33-budget-floors",
    title: "every role that spends is above its budget floor",
    kind: "read",
    run: async (ctx) => {
      const rest = makeRest();
      const low: string[] = [];
      for (const r of [...HOST_ROLES, "OPERATOR", "WATCHER"] as const) {
        const floor = floorFor(r);
        if (!floor) continue;
        const a = await account(r);
        const bal = BigInt(await rest.getBalance(a.cosmos).catch(() => "0"));
        ctx.log(`${r} ${uqorToQor(bal)} (floor ${uqorToQor(floor)})`);
        if (bal < floor) low.push(`${r} ${uqorToQor(bal)} < ${uqorToQor(floor)}`);
      }
      // A process below its floor exits 78 on purpose, so a red check here is
      // the guard working, not a broken gate.
      if (low.length) throw new Error(`below floor: ${low.join(", ")} — top up with pnpm pay OPERATOR <ROLE> <QOR> --send`);
    },
  },
];
