/** `pnpm tsx scripts/kill-holder.ts <agentId>` — the same path as the public button. */
import type { Hex } from "viem";
import { listAgents } from "@lazarus/core/genesis";

const agentId = (process.argv[2] ?? listAgents().at(-1)?.agentId) as Hex | undefined;
if (!agentId) {
  console.error("usage: pnpm tsx scripts/kill-holder.ts <agentId>");
  process.exit(1);
}
const r = await fetch(`${process.env.LZ_API_URL ?? "http://127.0.0.1:7300"}/v1/demo/kill`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ agentId }),
});
console.log(r.status, await r.text());
if (!r.ok) process.exit(1);
