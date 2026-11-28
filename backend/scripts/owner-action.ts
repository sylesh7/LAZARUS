/**
 * `pnpm owner:action --name <agent> --action pause|resume` — post a signed
 * OWNER_ACTION to the inbox. The owner's ML-DSA-87 key signs the dOa digest;
 * every host verifies it against the on-chain ownerPubkey (see observe.ts).
 *
 * PAUSE is the designed way to retire an agent: the holder stops heartbeating
 * and stops stepping the runtime, and backups do not take over a paused agent,
 * so a paused agent costs nothing in gas.
 */
import { account } from "@lazarus/core/env";
import { ACTION, agentIdFor, dOa, encodePost } from "@lazarus/core/codec";
import { domain } from "@lazarus/core/control";
import { signDigest } from "@lazarus/core/pq";
import { InboxFeed } from "@lazarus/core/feed";
import { postBytes } from "@lazarus/core/wallet";
import { listAgents } from "@lazarus/core/genesis";
import { evidence } from "@lazarus/core/log";
import type { Hex } from "viem";

const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

const owner = await account("OWNER");
const name = arg("name");
const which = (arg("action") ?? "").toLowerCase();
if (!name || !["pause", "resume"].includes(which)) {
  console.error("usage: pnpm owner:action --name researcher-1 --action pause|resume");
  console.error(`agents: ${listAgents().map((a) => a.name).join(", ")}`);
  process.exit(1);
}
const agentId = agentIdFor(name, owner.pqc.publicKey) as Hex;
if (!listAgents().some((a) => a.agentId === agentId)) {
  console.error(`no agent named ${name} (id would be ${agentId})`);
  process.exit(1);
}

// Nonce must strictly increase: hosts ignore a replayed or stale one.
const feed = new InboxFeed(undefined, "owner-action");
await feed.sync();
let last = 0n;
for (const e of feed.postsOf(agentId)) {
  if (e.post?.kind === "OWNER_ACTION" && e.post.body.nonce > last) last = e.post.body.nonce as bigint;
}
const nonce = last + 1n;
const action = which === "pause" ? ACTION.PAUSE : ACTION.RESUME;
const params = "0x" as Hex;
const ownerSig = signDigest(owner.pqc.secretKey, dOa(domain(), { agentId, action, nonce, params }));
const r = await postBytes(owner, encodePost("OWNER_ACTION", { agentId, action: BigInt(action), nonce, params, ownerSig }));
evidence("owner-action", r.transactionHash, { agent: name, agentId, action: which, nonce: nonce.toString() });
console.log(`${which} ${name} (nonce ${nonce}) posted: ${r.transactionHash}`);
