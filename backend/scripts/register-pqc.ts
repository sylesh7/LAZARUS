import { account, ROLES } from "@lazarus/core/env";
import { ensurePqcRegistered, onChainPqcKey } from "@lazarus/core/native";
import { evidence } from "@lazarus/core/log";

for (const role of ROLES) {
  const a = await account(role);
  const r = await ensurePqcRegistered(a);
  if (r.txHash) evidence("pqc-register", r.txHash, { role, address: a.cosmos });
  const k = await onChainPqcKey(a.cosmos);
  console.log(`${role.padEnd(9)} ${a.cosmos} registered=${k.registered} proven=${k.proven} ${r.already ? "(already)" : r.txHash}`);
  if (!k.proven) throw new Error(`${role}: key registered without proof of possession — LazarusControl will refuse it`);
}
