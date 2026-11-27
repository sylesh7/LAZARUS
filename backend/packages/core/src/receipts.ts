import { join } from "node:path";
import { buildSettlementReceipt, createRdkClient, verifySettlementReceipt, type SettlementReceipt } from "@qorechain/rdk";
import { NET, ROLLUP_ID, readJson, stateDir, writeJson } from "./env.js";
import { politeFetch } from "./polite.js";
import { robust } from "./rest.js";

let client: ReturnType<typeof createRdkClient> | undefined;
export function rdkClient() {
  if (!client) {
    client = createRdkClient({
      network: "testnet",
      endpoints: { rest: NET.rest, rpc: NET.rpc, evmRpc: NET.evm },
      fetch: politeFetch as any,
    });
    robust(client.rest);
  }
  return client;
}

const file = (i: number) => join(stateDir("receipts"), `${ROLLUP_ID}-${i}.json`);

export async function receiptFor(batchIndex: number): Promise<SettlementReceipt> {
  const cached = readJson<SettlementReceipt | null>(file(batchIndex), null);
  if (cached) return cached;
  const r = await buildSettlementReceipt(rdkClient(), ROLLUP_ID, batchIndex);
  writeJson(file(batchIndex), r);
  return r;
}

export async function verifyReceipt(r: SettlementReceipt) {
  return verifySettlementReceipt(r, { client: rdkClient() });
}
