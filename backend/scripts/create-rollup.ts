import { bondRollupSubmitterMsg, createRollupMsg, isRestNotFound } from "@qorechain/rdk";
import { account, ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { sendNative, simulateNative, type Msg } from "@lazarus/core/native";
import { deployments, saveDeployments } from "@lazarus/core/control";
import { evidence } from "@lazarus/core/log";
import { uqorToQor } from "@lazarus/core/bytes";

const SEND = process.argv.includes("--send");
const STAKE = 10_000_000_000n; // 10,000 QOR (F6)
const BOND = 1_000_000_000n; // 1,000 QOR (F7)
const rest = makeRest();
const op = await account("OPERATOR");

const params = await rest.getParams();
if (BigInt(params.minStakeForRollup) > STAKE) throw new Error(`min stake is now ${params.minStakeForRollup}`);
if (BigInt(params.minSubmitterBond ?? "0") > BOND) throw new Error(`min submitter bond is now ${params.minSubmitterBond}`);

const existing = await rest.getRollup(ROLLUP_ID).catch((e) => (isRestNotFound(e) ? undefined : Promise.reject(e)));
if (existing && existing.creator !== op.cosmos) throw new Error(`rollup id ${ROLLUP_ID} is taken by ${existing.creator}; set LZ_ROLLUP_ID`);

const balance = BigInt(await rest.getBalance(op.cosmos));
console.log(`OPERATOR ${op.cosmos} holds ${uqorToQor(balance)}`);

const create = createRollupMsg({
  creator: op.cosmos,
  rollupId: ROLLUP_ID,
  profile: "nft",
  vmType: "cosmwasm",
  stakeAmount: STAKE.toString(),
  sequencing: "based",
  executionVm: "qledger-v1",
} as any) as Msg;
const bond = bondRollupSubmitterMsg({ submitter: op.cosmos, rollupId: ROLLUP_ID, amount: BOND.toString() }) as Msg;

if (!existing) {
  const sim = await simulateNative(op, [create]);
  console.log(`simulate create: ${sim.ok ? `ok, gas ${sim.gasUsed}` : `FAILED: ${sim.error}`}`);
  if (!sim.ok) process.exit(1);
  if (!SEND) {
    console.log("dry run only. Re-run with --send to stake 10,000 QOR.");
    process.exit(0);
  }
  if (balance < STAKE + BOND + 10_000_000n) throw new Error("balance too low for stake + bond + fees");
  const r = await sendNative(op, [create], { gas: Math.ceil(sim.gasUsed * 1.4) });
  evidence("rollup-create", r.transactionHash, { rollupId: ROLLUP_ID });
  saveDeployments({ ...deployments(), rollup: { id: ROLLUP_ID, createTx: r.transactionHash } });
  console.log(`created ${ROLLUP_ID}: ${r.transactionHash}`);
}

const cur = await rest.getSubmitterBond(ROLLUP_ID, op.cosmos).catch(() => ({ amount: "0" }) as any);
if (BigInt(cur.amount) < BOND) {
  const sim = await simulateNative(op, [bond]);
  console.log(`simulate bond: ${sim.ok ? `ok, gas ${sim.gasUsed}` : `FAILED: ${sim.error}`}`);
  if (!sim.ok || !SEND) process.exit(sim.ok ? 0 : 1);
  const r = await sendNative(op, [bond], { gas: Math.ceil(sim.gasUsed * 1.4) });
  evidence("submitter-bond", r.transactionHash, { rollupId: ROLLUP_ID, submitter: op.cosmos });
  const d = deployments();
  saveDeployments({ ...d, rollup: { ...(d.rollup ?? { id: ROLLUP_ID, createTx: "?" }), bondTx: r.transactionHash } });
  console.log(`bonded: ${r.transactionHash}`);
}

const r = await rest.getRollup(ROLLUP_ID);
console.log(`status=${r.status} vm=${r.executionVm} seq=${r.sequencing} layer=${r.layerId} window=${r.challengeWindowSec}s bond=${r.challengeBond}`);
