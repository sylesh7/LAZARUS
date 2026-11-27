import { account, HOST_ROLES, type Role } from "@lazarus/core/env";
import { ensureKemRegistered } from "@lazarus/core/kem";
import { kemKeyOf, sealKeysOf } from "@lazarus/core/seal";
import { eqHex } from "@lazarus/core/bytes";
import { evidence } from "@lazarus/core/log";
import type { Check } from "../types.js";

const KEM_ROLES: Role[] = [...HOST_ROLES, "OWNER"];

export const checks: Check[] = [
  { id: "p06-pq-unit", title: "ML-DSA-87, Shamir, QoreSeal", kind: "unit", files: ["packages/core/test/pq.test.ts"] },
  {
    id: "p06-kem-register",
    title: "hosts + OWNER publish their ML-KEM-1024 keys on chain",
    kind: "paid",
    run: async (ctx) => {
      const out: Record<string, string> = {};
      for (const role of KEM_ROLES) {
        const acc = await account(role);
        const tx = await ensureKemRegistered(acc, sealKeysOf(role).mlkemPublicKey);
        if (tx) evidence("kem-register", tx, { role });
        out[role] = tx ?? "already";
        ctx.log(`${role}: ${out[role]}`);
      }
      return out;
    },
    verify: async () => {
      for (const role of KEM_ROLES) {
        const acc = await account(role);
        const k = await kemKeyOf(acc.cosmos);
        if (!eqHex(k, sealKeysOf(role).mlkemPublicKey)) throw new Error(`${role}: chain KEM key ≠ derived key`);
      }
    },
  },
];
