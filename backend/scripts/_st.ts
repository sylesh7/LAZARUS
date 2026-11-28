import { listAgents } from "@lazarus/core/genesis";
import { getAgent, read } from "@lazarus/core/control";
import { HOST_ROLES, account } from "@lazarus/core/env";
import { publicClient } from "@lazarus/core/evm";
const ags = listAgents();
console.log("agents.json entries:", ags.length);
const id = "0x" + "";
// the agent id is deterministic; recompute from OWNER pubkey + name
import { agentIdFor } from "@lazarus/core/codec";
const owner = await account("OWNER");
const agentId = agentIdFor("researcher-1", owner.pqc.publicKey);
console.log("agentId:", agentId);
const v = await getAgent(agentId);
console.log("exists:", v.exists, "epoch:", v.epoch, "holder:", v.holder);
console.log("wallet:", v.wallet, "threshold:", v.threshold, "lease/grace:", v.leaseBlocks, v.graceBlocks);
for (const r of HOST_ROLES) {
  const h = await account(r);
  const b = await read<bigint>("bondOf", [agentId, h.evm]);
  console.log(`  ${r} bond: ${b}`);
}
const rc = await publicClient.getTransactionReceipt({ hash: "0xa8a9e6e52971bd22f88a340ac74a9274df8739e5ea7c1e4238826ee539eb6309" }).catch((e) => undefined);
console.log("timed-out bond tx status:", rc ? rc.status : "NOT FOUND (never landed)");
