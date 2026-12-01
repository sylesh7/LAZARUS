import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import { keccak256, toBytes, type Hex } from "viem";
import { account, NET } from "@lazarus/core/env";
import { controlAddress, read } from "@lazarus/core/control";
import { dAp, dHb, dReg, dRet } from "@lazarus/core/codec";
import { signDigest } from "@lazarus/core/pq";
import { publicClient } from "@lazarus/core/evm";
import { makeRest } from "@lazarus/core/rest";
import type { Check } from "../types.js";

const PQC = "0x0000000000000000000000000000000000000a01";
const PQC_ABI = [{ type: "function", name: "pqcVerify", stateMutability: "view", inputs: [{ type: "bytes" }, { type: "bytes" }, { type: "bytes" }], outputs: [{ type: "bool" }] }] as const;

export const checks: Check[] = [
  {
    id: "p11-deploy",
    title: "deploy LazarusControl to Diana",
    kind: "paid",
    run: async () => {
      const r = spawnSync("pnpm", ["deploy:control"], { shell: SHELL, stdio: "inherit" });
      if (r.status !== 0) throw new Error("deploy failed");
      return { address: controlAddress() };
    },
    verify: async () => {
      const code = await publicClient.getCode({ address: controlAddress() });
      if (!code || code === "0x") throw new Error("no code at the deployed address");
    },
  },
  {
    id: "p11-digests-match-chain",
    title: "on-chain digests == TypeScript codec digests (golden cross-check on Diana)",
    kind: "read",
    run: async () => {
      const D = { chainId: NET.evmChainId, control: controlAddress() };
      const agentId = keccak256(toBytes("golden")) as Hex;
      const A = "0x1111111111111111111111111111111111111111" as const;
      const B = "0x2222222222222222222222222222222222222222" as const;
      const ck = keccak256(toBytes("ck")) as Hex;
      const hb = { epoch: 4n, seq: 9n, host: A, leaseUntil: 123n, checkpoint: ck };
      const chainHb = await read<Hex>("digestHeartbeat", [agentId, hb]);
      if (chainHb !== dHb(D, { agentId, ...hb })) throw new Error("heartbeat digest mismatch");
      const t = { agentId, newEpoch: 5n, candidate: A, checkpoint: ck, newWallet: agentId };
      if ((await read<Hex>("digestApproval", [t, B])) !== dAp(D, { ...t, approver: B })) throw new Error("approval digest mismatch");
      const pk = new Uint8Array(2592).fill(3);
      const reg = { agentId, hosts: [A, B], threshold: 2, wallet: ck, leaseBlocks: 15n, graceBlocks: 6n };
      if ((await read<Hex>("digestRegister", [reg, keccak256(pk)])) !== dReg(D, { ...reg, ownerPubkey: pk })) throw new Error("register digest mismatch");
      if ((await read<Hex>("digestRetire", [agentId, 7n])) !== dRet(D, { agentId, nonce: 7n })) throw new Error("retire digest mismatch");
    },
  },
  {
    id: "p11-real-pqcverify",
    title: "SDK pqcSign verifies in the live pqcVerify precompile; a flipped signature fails",
    kind: "read",
    run: async (ctx) => {
      const op = await account("OPERATOR");
      const digest = keccak256(toBytes(`lazarus-p11-${Date.now()}`));
      const sig = signDigest(op.pqc.secretKey, digest);
      const ok = await publicClient.readContract({ address: PQC, abi: PQC_ABI, functionName: "pqcVerify", args: [`0x${Buffer.from(op.pqc.publicKey).toString("hex")}`, sig, digest] });
      if (ok !== true) throw new Error("real signature did not verify on chain");
      const flipped = (sig.slice(0, 20) + (sig[20] === "a" ? "b" : "a") + sig.slice(21)) as Hex;
      const bad = await publicClient.readContract({ address: PQC, abi: PQC_ABI, functionName: "pqcVerify", args: [`0x${Buffer.from(op.pqc.publicKey).toString("hex")}`, flipped, digest] });
      if (bad !== false) throw new Error("flipped signature verified — STOP");
      ctx.log("pqcVerify: genuine=true, flipped=false");
    },
  },
  {
    id: "p11-heights-agree",
    title: "EVM block number ≈ native height (lease engine relies on one height)",
    kind: "read",
    run: async (ctx) => {
      const [evm, nat] = await Promise.all([publicClient.getBlockNumber(), makeRest().getLatestHeight()]);
      ctx.log(`evm ${evm} native ${nat}`);
      if (Math.abs(Number(evm) - nat) > 3) throw new Error(`heights differ by ${Number(evm) - nat}`);
    },
  },
];
