/**
 * `pnpm funder:sweep`         — DRY RUN: print the plan, send nothing.
 * `pnpm funder:sweep --send`  — actually distribute QOR to the 10 role accounts.
 *
 * The funder wallet is a COSMOS-native account (m/44'/118'/0'/0/0), not the
 * eth-native path LAZARUS roles use, so it needs its own signer:
 *   classical : directSignerFromPrivateKey(deriveNativeAccount(...).privateKey)
 *   PQC       : derivePqcCanonical(address, mnemonic)  — verified to equal the
 *               ML-DSA-87 key already registered on chain for this account
 * Diana refuses classical-only txs (v3.2.3+), so every send is a hybrid tx.
 *
 * One transaction per recipient: a failure cannot take the others down, and each
 * send produces its own evidence hash.
 */
import { StargateClient } from "@cosmjs/stargate";
import {
  MSG_SEND_TYPE_URL,
  derivePqcCanonical,
  deriveNativeAccount,
  directSignerFromPrivateKey,
  qorechainRegistry,
  signAndBroadcastHybrid,
} from "@qorechain/sdk";
import { RestClient } from "@qorechain/rdk";
import { account, NET, ROLES, type Role } from "@lazarus/core/env";
import { uqorToQor } from "@lazarus/core/bytes";
import { evidence, logger } from "@lazarus/core/log";
import { politeFetch } from "@lazarus/core/polite";

const log = logger("sweep");
const SEND = process.argv.includes("--send");
const QOR = 1_000_000n; // 1 QOR = 1e6 uqor

/** The funding plan from the build doc, Part I §4.1. */
const PLAN: Record<Role, bigint> = {
  OPERATOR: 11_150n * QOR, // 10,000 rollup stake + 1,000 submitter bond + 150 ops
  WATCHER: 1_020n * QOR, //  1,000 challenge bond + 20 ops
  ATTACKER: 1_010n * QOR, //  1,000 bond (gets slashed: 500 burned, 500 → WATCHER)
  HOST_A: 40n * QOR,
  HOST_B: 40n * QOR,
  HOST_C: 40n * QOR,
  HOST_D: 40n * QOR,
  HOST_E: 40n * QOR,
  PROVIDER: 5n * QOR,
  OWNER: 5n * QOR,
};

const GAS = 500_000n; // hybrid txs carry a 4,627-byte ML-DSA-87 sig + verify gas
const GAS_PRICE = 0.15; // uqor per gas (SDK default; chain floor 0.1)
const FEE_UQOR = BigInt(Math.ceil(Number(GAS) * GAS_PRICE));

const mnemonic = process.env.LZ_FUNDER_MNEMONIC?.trim();
if (!mnemonic) {
  console.error("Set LZ_FUNDER_MNEMONIC in backend/.env first (see: pnpm funder:check).");
  process.exit(1);
}
const index = Number(process.env.LZ_FUNDER_INDEX ?? 0);

const funder = await deriveNativeAccount(mnemonic, { accountIndex: index });
const pqcKeypair = derivePqcCanonical(funder.address, mnemonic);

const rest = new RestClient(NET.rest, { fetch: politeFetch as any });
const have = BigInt(await rest.getBalance(funder.address).catch(() => "0"));

const need = Object.values(PLAN).reduce((a, b) => a + b, 0n);
const fees = FEE_UQOR * BigInt(ROLES.length);

console.log(`\n${SEND ? "SENDING" : "DRY RUN"} — funder sweep\n`);
console.log(`  from     ${funder.address}  (cosmos path m/44'/118'/0'/0/${index})`);
console.log(`  balance  ${uqorToQor(have)}`);
console.log(`  to send  ${uqorToQor(need)}`);
console.log(`  fees     ${uqorToQor(fees)}  (${ROLES.length} txs × ${GAS} gas × ${GAS_PRICE} uqor)`);
console.log(`  left     ${uqorToQor(have - need - fees)}\n`);

if (have < need + fees) {
  console.error(`  INSUFFICIENT: short by ${uqorToQor(need + fees - have)}`);
  process.exit(1);
}

const targets: { role: Role; to: string; amount: bigint; before: bigint }[] = [];
for (const role of ROLES) {
  const a = await account(role);
  const before = BigInt(await rest.getBalance(a.cosmos).catch(() => "0"));
  targets.push({ role, to: a.cosmos, amount: PLAN[role], before });
}

console.log(`  role       recipient                                     amount          current`);
console.log(`  ────────── ───────────────────────────────────────────── ─────────────── ──────────────`);
for (const t of targets) {
  console.log(`  ${t.role.padEnd(10)} ${t.to} ${uqorToQor(t.amount).padStart(15)} ${uqorToQor(t.before).padStart(14)}`);
}

if (!SEND) {
  console.log(`\n  Nothing sent. Re-run with --send to execute:\n    pnpm funder:sweep --send\n`);
  process.exit(0);
}

const signer = await directSignerFromPrivateKey(funder.privateKey, "qor");
const transport = await StargateClient.connect(NET.rpc);
const { accountNumber, sequence } = await transport.getSequence(funder.address);
console.log(`\n  signer ready — accountNumber ${accountNumber}, sequence ${sequence}\n`);

let seq = BigInt(sequence);
let sent = 0n;
const failures: string[] = [];

for (const t of targets) {
  if (t.before >= t.amount) {
    console.log(`  = ${t.role.padEnd(10)} already holds ${uqorToQor(t.before)} — skipped`);
    continue;
  }
  try {
    const res = await signAndBroadcastHybrid({
      transport,
      registry: qorechainRegistry(),
      signer,
      pqcKeypair,
      chainId: NET.chainId,
      accountNumber,
      sequence: seq,
      messages: [
        {
          typeUrl: MSG_SEND_TYPE_URL,
          value: {
            fromAddress: funder.address,
            toAddress: t.to,
            amount: [{ denom: "uqor", amount: t.amount.toString() }],
          },
        },
      ],
      fee: { amount: [{ denom: "uqor", amount: FEE_UQOR.toString() }], gas: GAS.toString() },
      memo: `lazarus funding ${t.role}`,
      signBytesVersion: "auto",
      rest: NET.rest,
      fetch: politeFetch as any,
    });
    if (res.code !== 0) throw new Error(`code ${res.code}: ${res.rawLog ?? "no log"}`);
    seq += 1n;
    sent += t.amount;
    console.log(`  ✓ ${t.role.padEnd(10)} ${uqorToQor(t.amount).padStart(15)}  ${res.transactionHash}`);
    evidence("funding", res.transactionHash, { role: t.role, to: t.to, amountUqor: t.amount });
    log("funded", { role: t.role, tx: res.transactionHash });
  } catch (e) {
    const m = (e as Error)?.message ?? String(e);
    console.error(`  ✗ ${t.role.padEnd(10)} FAILED: ${m}`);
    failures.push(`${t.role}: ${m}`);
  }
}

console.log(`\n  sent ${uqorToQor(sent)} in total`);
if (failures.length > 0) {
  console.error(`\n  ${failures.length} failure(s):`);
  for (const f of failures) console.error(`    ${f}`);
  console.error(`\n  Re-run \`pnpm funder:sweep --send\` — accounts already funded are skipped.`);
  process.exit(1);
}
console.log(`\n  Now verify:  pnpm accounts   then   pnpm gate 1\n`);
