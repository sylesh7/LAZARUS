/**
 * `pnpm attack:bad-batch` — the fraud demo of Phase 26, run as ATTACKER.
 *
 * It bonds as a rollup submitter, plans an HONEST batch, then publishes it with
 * one byte of the state root flipped. The watchtower re-executes every batch
 * with the chain's own rule, sees the mismatch, and challenges it; the chain
 * rejects the batch and slashes the bond (half burned, half to the challenger).
 *
 * The honest operator is paused first so the forged batch takes the next index
 * — two submitters racing for one index wastes gas and muddies the evidence.
 *
 * Note ATTACKER is not the rollup creator, so it cannot produce the ML-DSA-87
 * anchor signature the creator attaches (batcher.ts:34). An unanchored batch is
 * still accepted optimistically, which is the point: the challenge, not the
 * anchor, is what rejects it.
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { bondRollupSubmitterMsg, planQledgerBatch, submitBatchMsg } from "@qorechain/rdk";
import { keccak256, toBytes } from "viem";
import { account, NET, ROLLUP_ID } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { sendNative, type Msg } from "@lazarus/core/native";
import { encodePost } from "@lazarus/core/codec";
import { postBytes } from "@lazarus/core/wallet";
import { evidence } from "@lazarus/core/log";
import { uqorToQor } from "@lazarus/core/bytes";
import { Rebuilder } from "../services/operator/src/rebuild.js";
import { PAUSE_FILE } from "../services/operator/src/batcher.js";

const rest = makeRest();
const atk = await account("ATTACKER");
const have = BigInt(await rest.getBalance(atk.cosmos).catch(() => "0"));
console.log(`ATTACKER ${atk.cosmos} holds ${uqorToQor(have)}`);
if (have < 1_001_000_000n) {
  console.error("ATTACKER needs > 1,000 QOR (the submitter bond) plus gas");
  process.exit(1);
}

// 1. pause the honest operator so our batch is the next index
writeFileSync(PAUSE_FILE(), `paused for the Phase 26 fraud demo at ${new Date().toISOString()}\n`);
console.log(`operator paused via ${PAUSE_FILE()} (it reads the file every round)`);
await new Promise((r) => setTimeout(r, 20_000));

// 2. bond (1,000 QOR) if needed
const bond = await rest.getSubmitterBond(ROLLUP_ID, atk.cosmos).catch(() => ({ amount: "0" }) as any);
if (BigInt(bond.amount) < 1_000_000_000n) {
  const r = await sendNative(atk, [bondRollupSubmitterMsg({ submitter: atk.cosmos, rollupId: ROLLUP_ID, amount: "1000000000" }) as Msg], { kind: "bond" });
  evidence("attacker-bond", r.transactionHash, { uqor: "1000000000" });
  console.log(`bonded 1,000 QOR: ${r.transactionHash}`);
} else {
  console.log(`already bonded ${uqorToQor(BigInt(bond.amount))}`);
}

// 3. make sure there is something to consume, then plan an honest batch…
await postBytes(
  atk,
  encodePost("INCIDENT", {
    agentId: keccak256(toBytes("fraud-demo")),
    epoch: 0n,
    reportHash: keccak256(toBytes(String(Date.now()))),
    uri: "lazarus://fraud-demo",
  }),
);
console.log("posted a filler INCIDENT; waiting 30 s for it to leave the 20-block fresh zone");
await new Promise((r) => setTimeout(r, 30_000));
const { ledger } = await new Rebuilder(rest, ROLLUP_ID).rebuild();
const plan = await planQledgerBatch(rest, { chainId: NET.chainId, rollupId: ROLLUP_ID, submitter: atk.cosmos, ledger });

// 4. …and lie: flip the first byte of the state root
const forged = Uint8Array.from(plan.input.stateRoot);
forged[0] ^= 0xff;
const r = await sendNative(atk, [submitBatchMsg({ ...plan.input, stateRoot: forged, sequencer: atk.cosmos }) as Msg], { kind: "submitBatch" });
evidence("forged-batch", r.transactionHash, { batchIndex: plan.input.batchIndex.toString(), honestRootFirstByte: plan.input.stateRoot[0], forgedFirstByte: forged[0] });
console.log(`forged batch ${plan.input.batchIndex} submitted: ${r.transactionHash}`);
console.log("watch the watchtower log for `challenged`; then run: pnpm gate 26");
console.log(`(the operator stays paused until you delete ${PAUSE_FILE()})`);
if (process.argv.includes("--auto-resume")) {
  await new Promise((r) => setTimeout(r, 120_000));
  if (existsSync(PAUSE_FILE())) rmSync(PAUSE_FILE());
  console.log("operator resumed");
}
