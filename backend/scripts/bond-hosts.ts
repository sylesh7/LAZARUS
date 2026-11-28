/** `pnpm bond-hosts [--agent <id>]` — complete or repair host bonds. Idempotent. */
import { bondHosts, listAgents } from "@lazarus/core/genesis";
import { agentIdFor } from "@lazarus/core/codec";
import { account } from "@lazarus/core/env";
import type { Hex } from "viem";

// Precedence: --agent, then --name, then the single recorded agent.
// (Taking listAgents()[0] before honouring --name silently bonds the wrong
// agent once more than one exists.)
const i = process.argv.indexOf("--agent");
const n = process.argv.indexOf("--name");
let agentId: Hex | undefined;
if (i > 0) agentId = process.argv[i + 1] as Hex;
else if (n > 0) agentId = agentIdFor(process.argv[n + 1], (await account("OWNER")).pqc.publicKey);
else if (listAgents().length === 1) agentId = listAgents()[0].agentId as Hex;
else if (listAgents().length > 1) {
  console.error(`several agents recorded; pass --name or --agent:\n${listAgents().map((a) => `  ${a.name}  ${a.agentId}`).join("\n")}`);
  process.exit(1);
}
if (!agentId) {
  console.error("usage: pnpm bond-hosts [--agent 0x…] [--name researcher-1]");
  process.exit(1);
}
console.log(`bonding hosts for ${agentId}`);
await bondHosts(agentId);
