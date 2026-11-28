import type { Address, Hex } from "viem";
import { postRollupDataMsg } from "@qorechain/rdk";
import { account, HOST_ROLES, ROLLUP_ID, readJson, stateDir, writeJson } from "./env.js";
import { agentIdFor, dReg, encodePost } from "./codec.js";
import { controlAddress, domain, getAgent, read, write } from "./control.js";
import { kemKeyOf, sealShare } from "./seal.js";
import { newWalletSeed, splitSeed } from "./shards.js";
import { sendNative, gasFor, type Msg } from "./native.js";
import { deposit, postBytes } from "./wallet.js";
import { evidence } from "./log.js";
import { hex, wipe } from "./bytes.js";
import { join } from "node:path";

export const PROFILES = {
  demo: { leaseBlocks: 15n, graceBlocks: 6n },
  steady: { leaseBlocks: 45n, graceBlocks: 15n },
} as const;
export type Profile = keyof typeof PROFILES;

export interface GenesisInput {
  name: string;
  profile: Profile;
  task: { title: string; pages: number[] };
  depositUqor: bigint;
  ownerPubkey: Uint8Array;
  /** Signs D_REG. CLI: OWNER role key. API: the browser returns the signature. */
  signRegister: (digest: Hex) => Promise<Hex>;
}

export interface AgentRecord {
  agentId: Hex;
  name: string;
  profile: Profile;
  wallet: Hex;
  registerTx: Hex;
  createdAt: string;
}

export const agentsFile = () => join(stateDir("agents"), "agents.json");
export const listAgents = () => readJson<AgentRecord[]>(agentsFile(), []);

export async function createAgent(g: GenesisInput, log: (m: string) => void = console.log): Promise<AgentRecord> {
  const op = await account("OPERATOR");
  const hosts = (await Promise.all(HOST_ROLES.map((r) => account(r)))).map((a) => a.evm.toLowerCase() as Address);
  const agentId = agentIdFor(g.name, g.ownerPubkey);
  if ((await getAgent(agentId)).exists) throw new Error(`agent ${g.name} already exists (${agentId})`);
  const { leaseBlocks, graceBlocks } = PROFILES[g.profile];

  // 1. seed + shares, each sealed to a host's ML-KEM key read from the chain registry
  const { seed, accountId } = newWalletSeed();
  const shares = await splitSeed(seed);
  const kems = await Promise.all(hosts.map((h) => kemKeyOf(h)));
  const deals = shares.map((share, i) =>
    encodePost("SHARD_DEAL", { agentId, dealEpoch: 1n, to: hosts[i], index: i + 1, envelope: sealShare({ agentId, epoch: 1n, index: i + 1, phase: "deal", share, recipientKem: kems[i] }) }),
  );
  deals.push(encodePost("SHARD_DEAL", { agentId, dealEpoch: 1n, to: hosts[0], index: 255, envelope: sealShare({ agentId, epoch: 1n, index: 255, phase: "deal", share: seed, recipientKem: kems[0] }) }));
  wipe(seed);
  shares.forEach(wipe);
  const dealTx = await sendNative(op, deals.map((data) => postRollupDataMsg({ poster: op.cosmos, rollupId: ROLLUP_ID, data }) as Msg), { gas: deals.length * gasFor("post") });
  evidence("genesis-shards", dealTx.transactionHash, { agentId, posts: deals.length });
  log(`shards dealt: ${dealTx.transactionHash}`);

  // 2. owner-signed registration, relayed by OPERATOR
  const reg = { agentId, hosts, threshold: 3, wallet: accountId, leaseBlocks, graceBlocks };
  const digest = dReg(domain(), { ...reg, ownerPubkey: g.ownerPubkey });
  const ownerSig = await g.signRegister(digest);
  const rc = await write(op, "registerAgent", [reg, hex(g.ownerPubkey), ownerSig], "register-agent");
  log(`registered: ${rc.transactionHash}`);

  // 3. GENESIS post + deposit
  const gen = encodePost("GENESIS", {
    agentId, control: controlAddress(), registerTx: rc.transactionHash, wallet: accountId, hosts, threshold: 3, leaseBlocks, graceBlocks, task: JSON.stringify(g.task),
  });
  const gp = await postBytes(op, gen);
  evidence("genesis-post", gp.transactionHash, { agentId });
  const dp = await deposit(op, accountId, g.depositUqor);
  evidence("genesis-deposit", dp.transactionHash, { agentId, amount: g.depositUqor.toString() });

  // 4. Record the agent BEFORE bonding.
  //
  // D12: the doc saves agents.json last, after the five bondHost calls. A bond
  // that times out therefore loses the record of an agent that is already
  // REGISTERED ON CHAIN and cannot be registered again (AgentExists) — leaving
  // the agent invisible to every tool that reads listAgents(). Persist first,
  // then bond idempotently, so genesis is resumable.
  const rec: AgentRecord = { agentId, name: g.name, profile: g.profile, wallet: accountId, registerTx: rc.transactionHash, createdAt: new Date().toISOString() };
  writeJson(agentsFile(), [...listAgents().filter((x) => x.agentId !== agentId), rec]);

  await bondHosts(agentId, log);
  return rec;
}

/** Bond 1 QOR per host, skipping any that already has a bond. Safe to re-run. */
export async function bondHosts(agentId: Hex, log: (m: string) => void = console.log): Promise<void> {
  for (const r of HOST_ROLES) {
    const h = await account(r);
    const already = await read<bigint>("bondOf", [agentId, h.evm.toLowerCase()]);
    if (already > 0n) {
      log(`${r} already bonded (${already})`);
      continue;
    }
    const rc = await write(h, "bondHost", [agentId, h.evm.toLowerCase()], `bond-${r}`, 1_000_000_000_000_000_000n);
    log(`${r} bonded: ${rc.transactionHash}`);
  }
}
