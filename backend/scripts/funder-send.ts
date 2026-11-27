/**
 * `pnpm funder:send <ROLE> <QOR>` — top one role up from the funder reserve.
 * Dry run unless --send. Same cosmos-path hybrid signer as funder:sweep.
 */
import { StargateClient } from "@cosmjs/stargate";
import { MSG_SEND_TYPE_URL, derivePqcCanonical, deriveNativeAccount, directSignerFromPrivateKey, qorechainRegistry, signAndBroadcastHybrid } from "@qorechain/sdk";
import { RestClient } from "@qorechain/rdk";
import { account, NET, ROLES, type Role } from "@lazarus/core/env";
import { uqorToQor } from "@lazarus/core/bytes";
import { evidence } from "@lazarus/core/log";
import { politeFetch } from "@lazarus/core/polite";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const SEND = process.argv.includes("--send");
const role = args[0] as Role;
const qor = Number(args[1]);
if (!ROLES.includes(role) || !Number.isFinite(qor) || qor <= 0) {
  console.error(`usage: pnpm funder:send <${ROLES.join("|")}> <QOR> [--send]`);
  process.exit(1);
}
const amount = BigInt(Math.round(qor * 1e6));

const mnemonic = process.env.LZ_FUNDER_MNEMONIC?.trim();
if (!mnemonic) { console.error("LZ_FUNDER_MNEMONIC missing from backend/.env"); process.exit(1); }
const index = Number(process.env.LZ_FUNDER_INDEX ?? 0);

const funder = await deriveNativeAccount(mnemonic, { accountIndex: index });
const pqcKeypair = derivePqcCanonical(funder.address, mnemonic);
const rest = new RestClient(NET.rest, { fetch: politeFetch as any });
const have = BigInt(await rest.getBalance(funder.address).catch(() => "0"));
const to = (await account(role)).cosmos;

const GAS = 500_000n;
const FEE = BigInt(Math.ceil(Number(GAS) * 0.15));
console.log(`\nfunder ${funder.address}  holds ${uqorToQor(have)}`);
console.log(`send   ${uqorToQor(amount)} -> ${role} ${to}`);
console.log(`fee    ${uqorToQor(FEE)}   left ${uqorToQor(have - amount - FEE)}\n`);
if (have < amount + FEE) { console.error("INSUFFICIENT in funder"); process.exit(1); }
if (!SEND) { console.log("dry run. add --send\n"); process.exit(0); }

const signer = await directSignerFromPrivateKey(funder.privateKey, "qor");
const transport = await StargateClient.connect(NET.rpc);
const { accountNumber, sequence } = await transport.getSequence(funder.address);
const res = await signAndBroadcastHybrid({
  transport, registry: qorechainRegistry(), signer, pqcKeypair,
  chainId: NET.chainId, accountNumber, sequence,
  messages: [{ typeUrl: MSG_SEND_TYPE_URL, value: { fromAddress: funder.address, toAddress: to, amount: [{ denom: "uqor", amount: amount.toString() }] } }],
  fee: { amount: [{ denom: "uqor", amount: FEE.toString() }], gas: GAS.toString() },
  memo: `lazarus topup ${role}`,
  signBytesVersion: "auto", rest: NET.rest, fetch: politeFetch as any,
});
if (res.code !== 0) throw new Error(`code ${res.code}: ${res.rawLog}`);
evidence("funding-topup", res.transactionHash, { role, to, amountUqor: amount });
console.log(`sent: ${res.transactionHash}`);
console.log(`${role} now holds ${uqorToQor(BigInt(await rest.getBalance(to)))}\n`);
