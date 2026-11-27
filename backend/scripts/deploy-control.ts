import type { Hex } from "viem";
import { account } from "@lazarus/core/env";
import { CONTROL_ABI, CONTROL_BYTECODE, deployments, saveDeployments } from "@lazarus/core/control";
import { ensureWindow, publicClient, walletFor, diana } from "@lazarus/core/evm";
import { evidence } from "@lazarus/core/log";

const d = deployments();
if (d.control?.address && !process.argv.includes("--force")) {
  console.log(`already deployed at ${d.control.address} (use --force to redeploy)`);
  process.exit(0);
}
const op = await account("OPERATOR");
const gasPrice = await publicClient.getGasPrice();
const gas = (await publicClient.estimateGas({ account: op.evm as Hex, data: CONTROL_BYTECODE })) * 13n / 10n;
// contract creation needs an UNSCOPED window (allowed_targets refuses creation)
await ensureWindow(op, { txs: 1, gas, gasPrice, targets: [] });
const hash = await walletFor(op).deployContract({ abi: CONTROL_ABI, bytecode: CONTROL_BYTECODE, gas, gasPrice, type: "legacy", chain: diana } as any);
const rc = await publicClient.waitForTransactionReceipt({ hash, timeout: 180_000 });
if (rc.status !== "success" || !rc.contractAddress) throw new Error(`deploy failed: ${hash}`);
saveDeployments({ ...d, control: { address: rc.contractAddress.toLowerCase() as Hex, txHash: hash, block: rc.blockNumber.toString() } });
evidence("deploy-control", hash, { address: rc.contractAddress, gasUsed: rc.gasUsed.toString() });
console.log(`LazarusControl deployed at ${rc.contractAddress} (tx ${hash})`);
