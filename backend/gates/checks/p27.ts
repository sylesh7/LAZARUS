import { existsSync, readFileSync } from "node:fs";
import { EVIDENCE_FILE, HOST_ROLES, account } from "@lazarus/core/env";
import { listAgents } from "@lazarus/core/genesis";
import { read } from "@lazarus/core/control";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p27-equivocation-evidence",
    title: "one host key, one (epoch, seq), two verifying signatures over two digests",
    kind: "unit",
    files: ["services/watchtower/test/equivocation.test.ts"],
  },
  {
    id: "p27-clone-slashed",
    title: "a host's conflicting heartbeats were reported and its bond slashed on chain",
    kind: "read",
    run: async (ctx) => {
      // The doc pins this to HOST_E on listAgents().at(-1). The rogue script
      // runs on the OLDEST agent (so the demo agent keeps five healthy hosts),
      // and the role is a flag, so the gate asks the chain which pair is
      // actually slashed instead of assuming one.
      let found: { agent: string; role: string } | undefined;
      for (const a of listAgents()) {
        for (const r of HOST_ROLES) {
          const h = await account(r);
          if (await read<boolean>("slashed", [a.agentId, h.evm])) {
            const bond = await read<bigint>("bondOf", [a.agentId, h.evm]);
            if (bond !== 0n) throw new Error(`${r} is slashed for ${a.name} but its bond is still ${bond}`);
            found = { agent: a.name, role: r };
          }
        }
      }
      if (!found) throw new Error("no host is slashed yet (run pnpm attack:clone with the watchtower running)");
      ctx.log(`${found.role} slashed for ${found.agent}; bond 0`);

      // And prove it was our watchtower's report that did it, not a prior phase.
      const lines = existsSync(EVIDENCE_FILE) ? readFileSync(EVIDENCE_FILE, "utf8").split("\n").filter(Boolean) : [];
      const slash = lines
        .map((l) => {
          try {
            return JSON.parse(l);
          } catch {
            return undefined;
          }
        })
        .filter((x) => x?.kind === "equivocation-slash")
        .at(-1);
      if (!slash) throw new Error("a host is slashed but no equivocation-slash evidence was recorded");
      ctx.log(`reported in ${slash.txHash} (epoch ${slash.epoch}, seq ${slash.seq})`);
    },
  },
];
