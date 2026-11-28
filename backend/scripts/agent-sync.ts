/**
 * `pnpm agent:sync --name <name> [--profile demo|steady]`
 *
 * Rebuild the local agents.json record for an agent that is already registered
 * on chain. Needed when genesis died after registerAgent but before persisting
 * (see D12) — the agent exists on chain and can never be registered again, so
 * the local record has to be reconstructed rather than recreated.
 *
 * Everything except the name and profile is read from the chain or the inbox.
 */
import type { Hex } from "viem";
import { account } from "@lazarus/core/env";
import { agentIdFor } from "@lazarus/core/codec";
import { getAgent } from "@lazarus/core/control";
import { InboxFeed } from "@lazarus/core/feed";
import { agentsFile, listAgents, PROFILES, type AgentRecord, type Profile } from "@lazarus/core/genesis";
import { writeJson } from "@lazarus/core/env";

const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};

const name = arg("name");
if (!name) {
  console.error("usage: pnpm agent:sync --name <name> [--profile demo|steady]");
  process.exit(1);
}

const owner = await account("OWNER");
const agentId = agentIdFor(name, owner.pqc.publicKey) as Hex;
const v = await getAgent(agentId);
if (!v.exists) {
  console.error(`agent "${name}" (${agentId}) is not registered on chain — run pnpm genesis instead`);
  process.exit(1);
}

// Infer the profile from the on-chain lease parameters unless told.
let profile = arg("profile") as Profile | undefined;
if (!profile) {
  profile = (Object.entries(PROFILES).find(([, p]) => p.leaseBlocks === v.leaseBlocks && p.graceBlocks === v.graceBlocks)?.[0] as Profile) ?? "demo";
}

// registerTx comes from the GENESIS post, which carries it.
const feed = new InboxFeed(undefined, "agent-sync");
await feed.sync();
const gen = feed.postsOf(agentId).find((e) => e.post?.kind === "GENESIS");
const registerTx = (gen?.post?.body.registerTx ?? "0x") as Hex;

const rec: AgentRecord = {
  agentId,
  name,
  profile,
  wallet: v.wallet,
  registerTx,
  createdAt: new Date().toISOString(),
};
writeJson(agentsFile(), [...listAgents().filter((x) => x.agentId !== agentId), rec]);
console.log(JSON.stringify(rec, null, 2));
console.log(`\nepoch ${v.epoch}, holder ${v.holder}, lease ${v.leaseBlocks}/${v.graceBlocks}`);
console.log(gen ? "GENESIS post found in inbox ✓" : "WARNING: no GENESIS post in the inbox — hosts cannot discover this agent");
