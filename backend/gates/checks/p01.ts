import { RestClient } from "@qorechain/rdk";
import { account, NET, readKeyFile, ROLES } from "@lazarus/core/env";
import { getJson, politeFetch } from "@lazarus/core/polite";
import type { Check } from "../types.js";

const rest = () => new RestClient(NET.rest, { fetch: politeFetch as any });

export const checks: Check[] = [
  {
    id: "p01-keyfile",
    title: "key file exists, mode 600, all roles present",
    kind: "read",
    run: async () => {
      const k = readKeyFile();
      for (const r of ROLES) if (!k[`LZ_${r}_MNEMONIC`]) throw new Error(`missing ${r}`);
    },
  },
  {
    id: "p01-chain",
    title: "Diana is up, v3.2.8+ rollup features on, precompiles active, EVM chain id 9800",
    kind: "read",
    run: async (ctx) => {
      const r = rest();
      const h = await r.getLatestHeight();
      if (!(h > 0)) throw new Error("no height");
      ctx.log(`height ${h}`);
      for (const f of ["rdk-post-rollup-data", "rdk-based-sequencing", "rdk-optimistic-reexec"]) {
        if (!(await r.isProtocolFeatureEnabled(f))) throw new Error(`protocol feature ${f} not enabled`);
      }
      const p = await r.getParams();
      ctx.log(`rdk params: minStake=${p.minStakeForRollup} minSubmitterBond=${p.minSubmitterBond} window=${p.defaultChallengeWindow}s feePerByte=${p.postedDataFeePerByte} retention=${p.postedDataRetentionBlocks}`);
      if (p.minSubmitterBond === undefined) throw new Error("node does not report v3.2.8 params");
      const vm = await getJson<any>(`${NET.rest}/cosmos/evm/vm/v1/params`);
      const active: string[] = (vm.body?.params?.active_static_precompiles ?? []).map((x: string) => x.toLowerCase());
      for (const a of ["0x0000000000000000000000000000000000000a01", "0x0000000000000000000000000000000000000a02"]) {
        if (!active.includes(a)) throw new Error(`precompile ${a} not active (active: ${active.join(",")})`);
      }
      const rpc = await fetch(NET.evm, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      }).then((x) => x.json() as Promise<{ result: string }>);
      if (Number(rpc.result) !== NET.evmChainId) throw new Error(`EVM chain id ${rpc.result}`);
    },
  },
  {
    id: "p01-balances",
    title: "every role holds ≥ 1 QOR (faucet done)",
    kind: "read",
    run: async (ctx) => {
      const r = rest();
      for (const role of ROLES) {
        const a = await account(role);
        const b = BigInt(await r.getBalance(a.cosmos).catch(() => "0"));
        ctx.log(`${role} ${b} uqor`);
        if (b < 1_000_000n) throw new Error(`${role} (${a.cosmos}) has < 1 QOR — use the faucet`);
      }
    },
  },
];
