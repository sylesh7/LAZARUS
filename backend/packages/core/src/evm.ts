import { closeSync, mkdirSync, openSync, statSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  type Abi,
  type Address,
  type Hex,
  type TransactionReceipt,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { closeEvmWindowMsg, fetchEvmWindow, openEvmWindowMsg, type UnifiedAccount } from "@qorechain/sdk";
import { HOME, NET } from "./env.js";
import { sendNative, type Msg } from "./native.js";
import { evidence } from "./log.js";
import { politeFetch } from "./polite.js";

export const diana = defineChain({
  id: NET.evmChainId,
  name: "QoreChain testnet (diana)",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [NET.evm] } },
});

export const publicClient = createPublicClient({ chain: diana, transport: http(NET.evm) });

export function walletFor(acc: UnifiedAccount) {
  return createWalletClient({ chain: diana, transport: http(NET.evm), account: privateKeyToAccount(acc.privateKey as Hex) });
}

const WEI_PER_UQOR = 1_000_000_000_000n;
export const weiToUqorCeil = (w: bigint) => (w + WEI_PER_UQOR - 1n) / WEI_PER_UQOR;

export async function windowStatus(acc: UnifiedAccount) {
  return fetchEvmWindow({ rest: NET.rest, address: acc.cosmos, fetch: politeFetch as any });
}

export async function openWindow(
  acc: UnifiedAccount,
  w: { blocks: number; maxTxs: number; maxValueUqor: bigint; allowedTargets?: string[] },
): Promise<string> {
  const msg = openEvmWindowMsg({
    sender: acc.cosmos,
    blocks: w.blocks,
    maxTxs: w.maxTxs,
    maxValue: w.maxValueUqor.toString(),
    ...(w.allowedTargets?.length ? { allowedTargets: w.allowedTargets } : {}),
  });
  const r = await sendNative(acc, [msg as Msg], { kind: "window" });
  evidence("evm-window-open", r.transactionHash, { account: acc.cosmos, ...w, maxValueUqor: w.maxValueUqor.toString() });
  return r.transactionHash;
}

export async function closeWindow(acc: UnifiedAccount): Promise<string | undefined> {
  const st = await windowStatus(acc);
  if (!st.found) return undefined;
  const r = await sendNative(acc, [closeEvmWindowMsg(acc.cosmos) as Msg], { kind: "window" });
  return r.transactionHash;
}

/** Cross-process lock per account (a window belongs to the account, not the process). */
export async function withAccountLock<T>(acc: UnifiedAccount, fn: () => Promise<T>, staleMs = 15 * 60_000): Promise<T> {
  const dir = join(HOME, "locks");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${acc.evm.toLowerCase()}.lock`);
  for (;;) {
    try {
      const fd = openSync(path, "wx");
      writeSync(fd, `${process.pid} ${new Date().toISOString()}\n`);
      closeSync(fd);
      break;
    } catch (e: any) {
      // Windows reports EPERM/EBUSY while another process is deleting the lock: same as "held".
      const held = e?.code === "EEXIST" || (process.platform === "win32" && ["EPERM", "EBUSY"].includes(e?.code));
      if (!held) throw e;
      try {
        if (Date.now() - statSync(path).mtimeMs > staleMs) unlinkSync(path);
      } catch {}
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  try {
    return await fn();
  } finally {
    try {
      unlinkSync(path);
    } catch {}
  }
}

/**
 * Make sure `acc` has a live window admitting `txs` more transactions of up to `gas` each
 * at `gasPrice` (plus `valueUqor`). Opens a fresh one when not. A scoped window (targets)
 * refuses contract creation — use `targets: []` for deployments.
 */
export async function ensureWindow(
  acc: UnifiedAccount,
  need: { txs: number; gas: bigint; gasPrice: bigint; valueUqor?: bigint; targets: string[]; blocks?: number },
): Promise<void> {
  const cost = weiToUqorCeil(need.gas * need.gasPrice) * BigInt(need.txs) + (need.valueUqor ?? 0n);
  const st = await windowStatus(acc);
  const sameScope =
    st.found &&
    st.allowedTargets.map((x) => x.toLowerCase()).sort().join(",") === need.targets.map((x) => x.toLowerCase()).sort().join(",");
  if (st.found && st.live && sameScope && st.remainingTxs >= BigInt(need.txs) && st.remainingValue >= cost && st.remainingBlocks > 20n) return;
  await openWindow(acc, {
    blocks: need.blocks ?? 2_000,
    maxTxs: Math.max(need.txs, 10),
    maxValueUqor: (cost * 3n) / 2n + 1n,
    allowedTargets: need.targets,
  });

  /**
   * D15: wait until the EVM lane can actually SEE the window.
   *
   * MsgOpenEVMWindow is a native-lane tx. Sending the EVM transaction the
   * instant it is included races the EVM side's view of it: the tx is refused
   * and silently dropped from the mempool, so viem waits out its receipt
   * timeout and the caller sees "Timed out while waiting for transaction".
   * Observed repeatedly on the first `bondHost` after a fresh window, with an
   * immediate retry then succeeding. Poll until the window reports live.
   */
  for (let i = 0; i < 20; i++) {
    const now = await windowStatus(acc);
    if (now.found && now.live && now.remainingTxs >= BigInt(need.txs) && now.remainingValue >= cost) return;
    await new Promise((r) => setTimeout(r, 1_500));
  }
  throw new Error(`EVM window for ${acc.cosmos} did not become live within 30 s of opening`);
}

export interface EvmCall {
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  valueWei?: bigint;
  gas?: bigint;
}

/** Estimate, ensure a scoped window, send as legacy EIP-155, wait, assert success. */
export async function evmWrite(acc: UnifiedAccount, call: EvmCall, label: string): Promise<TransactionReceipt> {
  return withAccountLock(acc, async () => {
    const gasPrice = await publicClient.getGasPrice();
    const est =
      call.gas ??
      ((await publicClient.estimateContractGas({
        address: call.address,
        abi: call.abi,
        functionName: call.functionName,
        args: call.args as any,
        value: call.valueWei,
        account: acc.evm as Address,
      })) *
        125n) /
        100n;
    await ensureWindow(acc, {
      txs: 1,
      gas: est,
      gasPrice,
      valueUqor: call.valueWei ? weiToUqorCeil(call.valueWei) : 0n,
      targets: [call.address],
    });
    const wallet = walletFor(acc);
    const hash = await wallet.writeContract({
      address: call.address,
      abi: call.abi,
      functionName: call.functionName,
      args: call.args as any,
      value: call.valueWei,
      gas: est,
      gasPrice,
      type: "legacy",
      chain: diana,
    } as any);
    const rc = await publicClient.waitForTransactionReceipt({ hash, timeout: 180_000 });
    if (rc.status !== "success") throw new Error(`${label}: EVM tx ${hash} reverted`);
    evidence(`evm:${label}`, hash, { from: acc.evm, to: call.address, gasUsed: rc.gasUsed.toString() });
    return rc;
  });
}
