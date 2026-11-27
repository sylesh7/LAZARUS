import { readFileSync } from "node:fs";
import type { Abi, Address, Hex } from "viem";
import type { UnifiedAccount } from "@qorechain/sdk";
import { DEPLOYMENTS_FILE, NET, readJson, writeJson } from "./env.js";
import { evmWrite, publicClient } from "./evm.js";

const art = JSON.parse(readFileSync(new URL("../abi/LazarusControl.json", import.meta.url), "utf8")) as { abi: Abi; bytecode: Hex };
export const CONTROL_ABI = art.abi;
export const CONTROL_BYTECODE = art.bytecode;

export interface Deployments {
  control?: { address: Address; txHash: Hex; block: string };
  rollup?: { id: string; createTx: string; bondTx?: string };
}
export const deployments = (): Deployments => readJson<Deployments>(DEPLOYMENTS_FILE, {});
export const saveDeployments = (d: Deployments) => writeJson(DEPLOYMENTS_FILE, d);

export function controlAddress(): Address {
  const a = deployments().control?.address;
  if (!a) throw new Error(`LazarusControl not deployed (no ${DEPLOYMENTS_FILE}); run Phase 11`);
  return a;
}

export const domain = () => ({ chainId: NET.evmChainId, control: controlAddress() });

export interface AgentView {
  exists: boolean;
  ownerKeyHash: Hex;
  hosts: Address[];
  threshold: number;
  epoch: bigint;
  holder: Address;
  wallet: Hex;
  checkpoint: Hex;
  leaseBlocks: bigint;
  graceBlocks: bigint;
  epochStartBlock: bigint;
  retired: boolean;
}

export async function getAgent(agentId: Hex): Promise<AgentView> {
  const v = (await publicClient.readContract({ address: controlAddress(), abi: CONTROL_ABI, functionName: "getAgent", args: [agentId] })) as any;
  return {
    exists: v.exists,
    ownerKeyHash: v.ownerKeyHash,
    hosts: (v.hosts as Address[]).map((h) => h.toLowerCase() as Address),
    threshold: Number(v.threshold),
    epoch: BigInt(v.epoch),
    holder: (v.holder as string).toLowerCase() as Address,
    wallet: v.wallet,
    checkpoint: v.checkpoint,
    leaseBlocks: BigInt(v.leaseBlocks),
    graceBlocks: BigInt(v.graceBlocks),
    epochStartBlock: BigInt(v.epochStartBlock),
    retired: v.retired,
  };
}

export async function ownerPubkeyOf(agentId: Hex): Promise<Hex> {
  return (await publicClient.readContract({ address: controlAddress(), abi: CONTROL_ABI, functionName: "ownerPubkey", args: [agentId] })) as Hex;
}

export const write = (acc: UnifiedAccount, functionName: string, args: readonly unknown[], label: string, valueWei?: bigint) =>
  evmWrite(acc, { address: controlAddress(), abi: CONTROL_ABI, functionName, args, valueWei }, label);

export const read = <T>(functionName: string, args: readonly unknown[]) =>
  publicClient.readContract({ address: controlAddress(), abi: CONTROL_ABI, functionName, args }) as Promise<T>;
