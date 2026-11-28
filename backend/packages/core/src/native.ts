import { StargateClient } from "@cosmjs/stargate";
import { createRdkRegistry } from "@qorechain/rdk";
import {
  EthNativeSigner,
  buildRegisterPqcKeyMsg,
  fetchPqcStatus,
  isRegisteredPqcKey,
  signProofOfPossession,
  type UnifiedAccount,
} from "@qorechain/sdk";
import { NET } from "./env.js";
import { getJson, politeFetch } from "./polite.js";

export type Msg = { typeUrl: string; value: unknown };

/** Gas limits per message kind. Cosmos charges the full limit × price, so Phase 20 calibrates `post`. */
const DEFAULT_GAS = {
  register: 700_000,
  post: 700_000,
  deposit: 400_000,
  bond: 400_000,
  createRollup: 600_000,
  submitBatch: 2_000_000,
  challenge: 1_500_000,
  withdraw: 600_000,
  window: 500_000,
  kem: 600_000,
  send: 200_000,
} as const;
export type GasKind = keyof typeof DEFAULT_GAS;

export function gasFor(kind: GasKind): number {
  const env = process.env[`LZ_GAS_${kind.toUpperCase()}`];
  return env ? Number(env) : DEFAULT_GAS[kind];
}

/** uqor per gas. Floor is 0.1; the RDK team ran the worked flow at 0.15 (F15, F16). */
export const GAS_PRICE_UQOR = Number(process.env.LZ_GAS_PRICE ?? 0.15);

export async function accountSeq(address: string): Promise<{ accountNumber: number; sequence: number } | undefined> {
  const { status, body } = await getJson<any>(`${NET.rest}/cosmos/auth/v1beta1/accounts/${address}`);
  if (status === 404) return undefined;
  if (status !== 200) throw new Error(`account ${address} unreadable (HTTP ${status})`);
  const a = body?.account?.base_account ?? body?.account;
  return { accountNumber: Number(a.account_number), sequence: Number(a.sequence ?? 0) };
}

let transport: StargateClient | undefined;
async function getTransport(): Promise<StargateClient> {
  transport ??= await StargateClient.connect(NET.rpc);
  return transport;
}

/** In-process queue per sender: one in-flight tx per account, so sequences never collide locally. */
const queues = new Map<string, Promise<unknown>>();
function serial<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = queues.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  queues.set(key, next.catch(() => undefined));
  return next;
}

export interface SendResult {
  transactionHash: string;
  height?: number;
  gasUsed?: bigint;
  gasWanted?: bigint;
}

export interface SendOpts {
  gas?: number;
  kind?: GasKind;
  classical?: boolean;
  memo?: string;
}

async function sendOnce(acc: UnifiedAccount, messages: Msg[], opts: SendOpts): Promise<SendResult> {
  const seq = await accountSeq(acc.cosmos);
  if (!seq) throw new Error(`${acc.cosmos} does not exist on chain yet: fund it first`);
  const gas = opts.gas ?? gasFor(opts.kind ?? "post");
  const rdk = messages.some((m) => m.typeUrl.startsWith("/qorechain.rdk."));
  if (rdk && messages.some((m) => !m.typeUrl.startsWith("/qorechain.rdk.") && !m.typeUrl.startsWith("/cosmos."))) {
    throw new Error("do not mix rdk and pqc/evm messages in one tx (different registries)");
  }
  const signer = new EthNativeSigner(acc, {
    rest: NET.rest,
    fetch: politeFetch as any,
    signMode: opts.classical ? "classical" : "hybrid",
    ...(rdk ? { registry: createRdkRegistry() as any } : {}),
  });
  const res = await signer.signAndBroadcast(await getTransport(), {
    chainId: NET.chainId,
    accountNumber: seq.accountNumber,
    sequence: seq.sequence,
    fee: { amount: [{ denom: "uqor", amount: String(Math.ceil(gas * GAS_PRICE_UQOR)) }], gas: String(gas) },
    messages: messages as any,
    memo: opts.memo,
  });
  if (res.code !== 0) {
    const e = new Error(`tx ${res.transactionHash} failed (code ${res.code}): ${res.rawLog ?? ""}`) as Error & { code?: number; rawLog?: string };
    e.code = res.code;
    e.rawLog = res.rawLog;
    throw e;
  }
  return { transactionHash: res.transactionHash, height: res.height, gasUsed: res.gasUsed, gasWanted: res.gasWanted };
}

/**
 * Sign (hybrid by default) and broadcast native-lane messages from a unified account.
 * Retries a sequence mismatch caused by another process using the same account.
 */
export function sendNative(acc: UnifiedAccount, messages: Msg[], opts: SendOpts = {}): Promise<SendResult> {
  return serial(acc.cosmos, async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await sendOnce(acc, messages, opts);
      } catch (e: any) {
        if (attempt < 4 && /sequence mismatch|incorrect account sequence/i.test(String(e?.message))) {
          await new Promise((r) => setTimeout(r, 1500 + attempt * 1500));
          continue;
        }
        throw e;
      }
    }
  });
}

/** Register the account's ML-DSA-87 key with a proof of possession (the one classical-allowed tx). */
export async function ensurePqcRegistered(acc: UnifiedAccount): Promise<{ already: boolean; txHash?: string }> {
  const st = await fetchPqcStatus({ rest: NET.rest, address: acc.cosmos, fetch: politeFetch as any });
  if (st.registered) {
    const mine = isRegisteredPqcKey(st, acc.pqc.publicKey);
    if (mine === false) throw new Error(`${acc.cosmos} has a DIFFERENT PQC key registered; do not use this account`);
    return { already: true };
  }
  const proofOfPossession = signProofOfPossession({ chainId: NET.chainId, account: acc.cosmos, keypair: acc.pqc });
  const msg = buildRegisterPqcKeyMsg(acc.cosmos, { pqcKeypair: acc.pqc, proofOfPossession });
  const r = await sendNative(acc, [msg as Msg], { classical: true, kind: "register" });
  return { already: false, txHash: r.transactionHash };
}

/** On-chain ML-DSA-87 public key + possession flag of any address. */
export async function onChainPqcKey(address: string): Promise<{ registered: boolean; pubkey?: Uint8Array; proven: boolean }> {
  const { pqcStatusPublicKey } = await import("@qorechain/sdk");
  const st = await fetchPqcStatus({ rest: NET.rest, address, fetch: politeFetch as any });
  return { registered: st.registered, pubkey: pqcStatusPublicKey(st), proven: st.possessionProven === true };
}

/** Simulate native messages exactly as they would be signed (REST /cosmos/tx/v1beta1/simulate). */
export async function simulateNative(acc: UnifiedAccount, messages: Msg[]): Promise<{ ok: true; gasUsed: number } | { ok: false; error: string }> {
  const seq = await accountSeq(acc.cosmos);
  if (!seq) return { ok: false, error: "account does not exist on chain" };
  const rdk = messages.some((m) => m.typeUrl.startsWith("/qorechain.rdk."));
  const signer = new EthNativeSigner(acc, { rest: NET.rest, fetch: politeFetch as any, signMode: "hybrid", ...(rdk ? { registry: createRdkRegistry() as any } : {}) });
  const signBytesVersion = await signer.resolveSignBytesVersion(NET.chainId);
  const signed = signer.sign({
    chainId: NET.chainId,
    accountNumber: seq.accountNumber,
    sequence: seq.sequence,
    messages: messages as any,
    fee: { amount: [{ denom: "uqor", amount: "500000" }], gas: "3000000" },
    signBytesVersion,
  });
  const r = await politeFetch(`${NET.rest}/cosmos/tx/v1beta1/simulate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tx_bytes: Buffer.from(signed.txRawBytes).toString("base64") }),
  });
  const j = (await r.json().catch(() => ({}))) as { gas_info?: { gas_used: string }; message?: string };
  if (!r.ok || !j.gas_info) return { ok: false, error: j.message ?? `HTTP ${r.status}` };
  return { ok: true, gasUsed: Number(j.gas_info.gas_used) };
}

/** The inbox sequences a tx produced (rdk_data_posted events), waiting for the indexer. */
export async function postedSequences(txHash: string, rollupId: string, timeoutMs = 30_000): Promise<bigint[]> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const { status, body } = await getJson<any>(`${NET.rest}/cosmos/tx/v1beta1/txs/${txHash}`);
    if (status === 200) {
      const out: bigint[] = [];
      for (const ev of body?.tx_response?.events ?? []) {
        if (ev.type !== "rdk_data_posted") continue;
        const a: Record<string, string> = {};
        for (const at of ev.attributes ?? []) a[at.key] = at.value;
        if (a.rollup_id === rollupId && a.sequence) out.push(BigInt(a.sequence));
      }
      if (out.length) return out;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`no rdk_data_posted sequence for ${txHash}`);
}
