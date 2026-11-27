import { account, ROLES } from "@lazarus/core/env";
import { ensurePqcRegistered, onChainPqcKey } from "@lazarus/core/native";
import { evidence } from "@lazarus/core/log";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p03-register-all",
    title: "every role has its ML-DSA-87 key registered with proof of possession",
    kind: "paid",
    run: async (ctx) => {
      const out: Record<string, string> = {};
      for (const role of ROLES) {
        const a = await account(role);
        const r = await ensurePqcRegistered(a);
        if (r.txHash) evidence("pqc-register", r.txHash, { role });
        out[role] = r.txHash ?? "already";
        ctx.log(`${role}: ${out[role]}`);
      }
      return out;
    },
    verify: async () => {
      for (const role of ROLES) {
        const a = await account(role);
        const k = await onChainPqcKey(a.cosmos);
        if (!k.registered || !k.proven) throw new Error(`${role} not registered+proven`);
        if (Buffer.compare(Buffer.from(k.pubkey!), Buffer.from(a.pqc.publicKey)) !== 0) throw new Error(`${role} key mismatch`);
      }
    },
  },
];
