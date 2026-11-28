import { keccak256, toBytes } from "viem";
import { postRollupDataMsg } from "@qorechain/rdk";
import { account, ROLLUP_ID } from "@lazarus/core/env";
import { encodePost } from "@lazarus/core/codec";
import { simulateNative, GAS_PRICE_UQOR, type Msg } from "@lazarus/core/native";

const host = await account("HOST_A");
const id = keccak256(toBytes("calibrate"));
const hb = encodePost("HEARTBEAT", { agentId: id, epoch: 1n, seq: 1n, host: host.evm, leaseUntil: 1n, checkpoint: id, sig: new Uint8Array(4627) });
const sim = await simulateNative(host, [postRollupDataMsg({ poster: host.cosmos, rollupId: ROLLUP_ID, data: hb }) as Msg]);
if (!sim.ok) throw new Error(sim.error);
const gas = Math.ceil(sim.gasUsed * 1.3);
const fee = gas * GAS_PRICE_UQOR;
const byteFee = Math.max(1024, hb.length) * 10;
console.log(`heartbeat post: ${hb.length} bytes, simulated gas ${sim.gasUsed} → set LZ_GAS_POST=${gas}`);
console.log(`cost per heartbeat ≈ ${((fee + byteFee) / 1e6).toFixed(4)} QOR (gas fee ${fee} + byte fee ${byteFee} uqor)`);
