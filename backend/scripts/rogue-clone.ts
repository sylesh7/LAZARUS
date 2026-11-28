/**
 * `pnpm attack:clone [--role HOST_E] [--name <agent>]` — the Phase 27 demo.
 *
 * Makes one host sign TWO different heartbeats for the same (epoch, seq). That
 * pair is only producible by two processes sharing one host identity, which is
 * exactly what the contract treats as proof of a clone.
 *
 * `leaseUntil: 1` makes both posts useless as leases — the lease engine ignores
 * them — so the rogue pair cannot disturb the real holder. It still proves the
 * equivocation, which is the point.
 *
 * Subject choice deviates from the doc, which takes `listAgents().at(-1)`. A
 * slash is permanent and per agent: the host can never again be a candidate or
 * an approver for it. The newest agent is the one P34's demo runs on, so the
 * default here is the OLDEST agent instead — the retired demo one — and
 * `--name` overrides it.
 */
import { keccak256, toBytes, type Address, type Hex } from "viem";
import { account, type HostRole } from "@lazarus/core/env";
import { listAgents } from "@lazarus/core/genesis";
import { domain, getAgent, read } from "@lazarus/core/control";
import { dHb, encodePost } from "@lazarus/core/codec";
import { signDigest } from "@lazarus/core/pq";
import { postBytes } from "@lazarus/core/wallet";
import { makeRest } from "@lazarus/core/rest";
import { uqorToQor } from "@lazarus/core/bytes";
import { evidence } from "@lazarus/core/log";

const arg = (k: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const role = (arg("role") ?? "HOST_E") as HostRole;
const name = arg("name");
const agents = listAgents();
const agent = name ? agents.find((a) => a.name === name) : agents[0];
if (!agent) {
  console.error(`no agent ${name ?? "(none recorded)"}; have: ${agents.map((a) => a.name).join(", ")}`);
  process.exit(1);
}
const v = await getAgent(agent.agentId as Hex);
const h = await account(role);

if (await read<boolean>("slashed", [agent.agentId, h.evm])) {
  console.log(`${role} is already slashed for ${agent.name} — nothing to prove twice`);
  process.exit(0);
}
const bond = await read<bigint>("bondOf", [agent.agentId, h.evm]);
const bal = BigInt(await makeRest().getBalance(h.cosmos).catch(() => "0"));
console.log(`subject ${agent.name} (${agent.profile}), epoch ${v.epoch}`);
console.log(`${role} bond ${uqorToQor(bond)}, gas balance ${uqorToQor(bal)}`);
if (bal < 250_000n) {
  console.error(`${role} cannot pay for two posts (needs ~0.25 QOR): top it up with pnpm pay OPERATOR ${role} 1 --send`);
  process.exit(1);
}

const seq = 1_000_000n + BigInt(Math.floor(Math.random() * 1000));
const base = { agentId: agent.agentId as Hex, epoch: v.epoch, seq, host: h.evm.toLowerCase() as Address, leaseUntil: 1n };
for (const label of ["fork-A", "fork-B"]) {
  const body = { ...base, checkpoint: keccak256(toBytes(label)) as Hex };
  const sig = signDigest(h.pqc.secretKey, dHb(domain(), body));
  const r = await postBytes(h, encodePost("HEARTBEAT", { ...body, sig }));
  evidence("rogue-heartbeat", r.transactionHash, { role, label, agent: agent.name, epoch: v.epoch.toString(), seq: seq.toString() });
  console.log(`${role} signed ${label} for (epoch ${v.epoch}, seq ${seq}): ${r.transactionHash}`);
}
console.log("Two conflicting signed heartbeats are on chain. The watchtower should slash within ~10 s.");
console.log("Then run: pnpm gate 27");
