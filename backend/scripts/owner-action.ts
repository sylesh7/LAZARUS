/**
 * `pnpm owner:action --action rewind|forget|withdraw|pause|resume [...]` — post a
 * signed OWNER_ACTION. The owner's ML-DSA-87 key signs the `dOa` digest and
 * every host verifies it against the on-chain `ownerPubkey`; the post itself is
 * paid for by OPERATOR, so the owner key never needs gas.
 *
 *   pnpm owner:action --action rewind  --sources 0x<nodeId>[,0x…]
 *   pnpm owner:action --action forget  --mem 2
 *   pnpm owner:action --action withdraw --to qor1… --amount 1.5
 *   pnpm owner:action --action pause|resume
 *
 * Always `owner:action`, never `pnpm owner`: `owner` is a BUILT-IN npm/pnpm
 * command (it manages package owners on the registry), so `pnpm owner …` never
 * reaches this file — it fails with "npm error Manage package owners" and looks
 * like a broken script. The `owner` entry in package.json is unreachable for
 * the same reason and only `owner:action` should be used.
 *
 * `--name <agent>` or `--agent 0x…` picks the subject; the default is the
 * newest recorded agent.
 *
 * PAUSE and RESUME are lease state read by `observe`, so no SURGERY ack
 * follows them; the other three are work the holder does exactly once.
 */
import type { Hex } from "viem";
import { account } from "@lazarus/core/env";
import { listAgents } from "@lazarus/core/genesis";
import { observe } from "@lazarus/core/observe";
import { InboxFeed } from "@lazarus/core/feed";
import { ACTION, agentIdFor, encForget, encRewind, encWithdraw } from "@lazarus/core/codec";
import { nextOwnerNonce, ownerActionDigest, ownerActionPost } from "@lazarus/core/owner";
import { signDigest } from "@lazarus/core/pq";
import { postBytes } from "@lazarus/core/wallet";
import { makeRest } from "@lazarus/core/rest";
import { evidence } from "@lazarus/core/log";

const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const owner = await account("OWNER");
const kind = (arg("action") ?? "").toLowerCase() as "rewind" | "forget" | "withdraw" | "pause" | "resume";
const action = { rewind: ACTION.REWIND, forget: ACTION.FORGET, withdraw: ACTION.WITHDRAW, pause: ACTION.PAUSE, resume: ACTION.RESUME }[kind];
if (!action) {
  console.error("usage: pnpm owner:action --action rewind|forget|withdraw|pause|resume [--name <agent>] [--sources 0x…] [--mem N] [--to addr --amount QOR]");
  console.error(`agents: ${listAgents().map((a) => a.name).join(", ")}`);
  process.exit(1);
}

const byName = arg("name");
const agentId = (arg("agent") ??
  (byName ? agentIdFor(byName, owner.pqc.publicKey) : listAgents().at(-1)?.agentId)) as Hex | undefined;
if (!agentId) {
  console.error("no agent recorded; pass --agent or --name");
  process.exit(1);
}
const rec = listAgents().find((a) => a.agentId.toLowerCase() === agentId.toLowerCase());
if (!rec) {
  console.error(`no agent ${byName ?? agentId} recorded (id would be ${agentId})`);
  process.exit(1);
}

const feed = new InboxFeed(undefined, "cli");
await feed.sync();
const o = await observe(feed, agentId, BigInt(await makeRest().getLatestHeight()));

const params: Hex =
  kind === "rewind"
    ? encRewind(
        (arg("sources") ?? "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean) as Hex[],
      )
    : kind === "forget"
      ? encForget(BigInt(arg("mem") ?? "0"))
      : kind === "withdraw"
        ? encWithdraw(arg("to") ?? owner.cosmos, BigInt(Math.round(Number(arg("amount") ?? "1") * 1e6)))
        : "0x";

if (kind === "rewind" && params === encRewind([])) {
  console.error("--sources is empty: a rewind with no roots removes nothing. Run pnpm owner:audit to find the node id.");
  process.exit(1);
}

const nonce = nextOwnerNonce(o);
const sig = signDigest(owner.pqc.secretKey, ownerActionDigest(agentId, action, nonce, params));
const r = await postBytes(await account("OPERATOR"), ownerActionPost(agentId, action, nonce, params, sig));
evidence(`owner-${kind}`, r.transactionHash, { agent: rec.name, agentId, nonce: nonce.toString(), params });
console.log(`${kind} on ${rec.name} (nonce ${nonce}) posted: ${r.transactionHash}`);
