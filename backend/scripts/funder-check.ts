/**
 * Read-only probe of the funding account, BEFORE we try to move anything.
 *
 * Diana refuses `classical_only` keys (SDK: KEY_TYPE_CLASSICAL_ONLY, "the key
 * type the chain refuses from v3.2.3"; Diana is v3.2.9). Every transaction is
 * hybrid: secp256k1 + ML-DSA-87. The ML-DSA-87 secret is NOT derivable from the
 * secp256k1 private key — it comes from the mnemonic (deriveUnifiedAccount) or
 * from an independent recovery code / pqcSecret (unifiedAccountFromSeed).
 *
 * So this script answers one question: with what we have, can we sign for the
 * funder, or do we need to ask for more?
 *
 * Secrets are read from ~/.lazarus/funder.env (mode 600, outside the repo).
 * Nothing secret is printed.
 */
import { assertPrivate } from "@lazarus/core/platform";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { privateKeyToAccount } from "viem/accounts";
import {
  deriveUnifiedAccount,
  fetchPqcStatus,
  pqcKeyFromRecoveryCode,
  pqcStatusPublicKey,
  qoreAddresses,
  unifiedAccountFromSeed,
} from "@qorechain/sdk";
import { RestClient } from "@qorechain/rdk";
import { NET } from "@lazarus/core/env";
import { hex, uqorToQor } from "@lazarus/core/bytes";
import { politeFetch } from "@lazarus/core/polite";

const HOME_DIR = join(homedir(), ".lazarus");
/** Either file works: the master key file, or a separate funder file. */
const CANDIDATE_FILES = process.env.LZ_FUNDER_FILE
  ? [process.env.LZ_FUNDER_FILE]
  : [join(HOME_DIR, "keys.env"), join(HOME_DIR, "funder.env")];
const FILES = CANDIDATE_FILES.filter((f) => existsSync(f));

if (FILES.length === 0 && !process.env.LZ_FUNDER_MNEMONIC && !process.env.LZ_FUNDER_PRIVATE_KEY) {
  console.error(`No funder key in backend/.env, and no key file (looked in ${CANDIDATE_FILES.join(" and ")}).

Paste the funder key into ~/.lazarus/keys.env (mode 600, outside the repo).

Add ONE of these lines — a mnemonic is preferred (it carries the ML-DSA-87 key):

  LZ_FUNDER_MNEMONIC="word word word ... word"       # 12 or 24 words
  # or
  LZ_FUNDER_PRIVATE_KEY=0x<64 hex chars>
  LZ_FUNDER_RECOVERY_CODE=QRC1-...                   # optional, if they have one

optional:
  LZ_FUNDER_INDEX=0                                  # HD index, default 0
`);
  process.exit(1);
}

/** .env is already merged into process.env by env.ts (loadDotEnv), so start there. */
const env: Record<string, string> = {};
for (const k of ["LZ_FUNDER_MNEMONIC", "LZ_FUNDER_PRIVATE_KEY", "LZ_FUNDER_RECOVERY_CODE", "LZ_FUNDER_INDEX"]) {
  const v = process.env[k];
  if (v) env[k] = v.trim();
}
for (const file of FILES) {
  try {
    assertPrivate(file);
  } catch (e: any) {
    console.error(e.message);
    process.exit(1);
  }
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*(LZ_[A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) env[m[1]] = m[2].trim();
  }
}

if (!env.LZ_FUNDER_MNEMONIC && !env.LZ_FUNDER_PRIVATE_KEY) {
  console.error(`No funder key in ${FILES.join(" or ")}.

Add ONE of these lines to ~/.lazarus/keys.env:

  LZ_FUNDER_MNEMONIC="word word ... word"
  LZ_FUNDER_PRIVATE_KEY=0x<64 hex chars>

(optional)
  LZ_FUNDER_RECOVERY_CODE=QRC1-...
  LZ_FUNDER_INDEX=0
`);
  process.exit(1);
}

const mnemonic = env.LZ_FUNDER_MNEMONIC;
const privateKey = env.LZ_FUNDER_PRIVATE_KEY;
const recoveryCode = env.LZ_FUNDER_RECOVERY_CODE;
const index = Number(env.LZ_FUNDER_INDEX ?? 0);

/** Addresses only — works from a bare private key, no PQC material needed. */
function addressesFromPrivateKey(pk: string) {
  const evm = privateKeyToAccount(pk.startsWith("0x") ? (pk as `0x${string}`) : (`0x${pk}` as `0x${string}`)).address;
  return qoreAddresses({ evm });
}

const candidates: { how: string; pqcPubkey?: Uint8Array }[] = [];
let cosmos: string;
let evm: string;

if (mnemonic) {
  const a = await deriveUnifiedAccount(mnemonic, index);
  cosmos = a.cosmos;
  evm = a.evm;
  candidates.push({ how: `mnemonic (deriveUnifiedAccount, index ${index})`, pqcPubkey: a.pqc.publicKey });
} else {
  const addrs = addressesFromPrivateKey(privateKey!);
  cosmos = addrs.cosmos;
  evm = addrs.evm;
  const seed = Uint8Array.from(Buffer.from(privateKey!.replace(/^0x/, ""), "hex"));
  if (seed.length === 32) {
    try {
      const legacy = unifiedAccountFromSeed(seed, { legacySeedDerivation: true });
      candidates.push({ how: "private key, pre-0.13.0 seed derivation (legacy accounts only)", pqcPubkey: legacy.pqc.publicKey });
    } catch {
      /* not a valid scalar — the status read below still works */
    }
  }
  if (recoveryCode) {
    try {
      const kp = pqcKeyFromRecoveryCode(recoveryCode, cosmos);
      candidates.push({ how: "private key + QRC1 recovery code", pqcPubkey: kp.publicKey });
    } catch (e) {
      console.error(`  ! recovery code did not parse: ${(e as Error).message}`);
    }
  }
}

console.log(`\nFunder account`);
console.log(`  native   ${cosmos}`);
console.log(`  evm      ${evm}`);

const rest = new RestClient(NET.rest, { fetch: politeFetch as any });
const balance = BigInt(await rest.getBalance(cosmos).catch(() => "0"));
console.log(`  balance  ${uqorToQor(balance)}  (${balance} uqor)`);

const status = await fetchPqcStatus({ rest: NET.rest, address: cosmos, fetch: politeFetch as any });
console.log(`\nPQC registration`);
console.log(`  registered        ${status.registered}`);
if (status.algorithmId !== undefined) console.log(`  algorithmId       ${status.algorithmId}  (1 = ML-DSA-87)`);
if (status.possessionProven !== undefined) console.log(`  possessionProven  ${status.possessionProven}`);

const onChain = pqcStatusPublicKey(status);
let matched: string | undefined;
for (const c of candidates) {
  if (onChain && c.pqcPubkey && hex(onChain) === hex(c.pqcPubkey)) matched = c.how;
}

console.log(`\nCan we sign for this account?`);
if (!status.registered) {
  console.log(`  NO KEY REGISTERED → we can bootstrap one.`);
  console.log(`  MsgRegisterPQCKeyV2 is the chain's classical-exempt path (fact F26: "the one tx`);
  console.log(`  allowed classically"), so the bare private key is enough: register a fresh`);
  console.log(`  ML-DSA-87 key we hold, then send hybrid transactions normally.`);
  console.log(`  → VERDICT: a private key alone is ENOUGH. Run: pnpm funder:sweep`);
} else if (matched) {
  console.log(`  YES — the registered key matches: ${matched}`);
  console.log(`  → VERDICT: we can sign. Run: pnpm funder:sweep`);
} else {
  console.log(`  NO. A key is already registered and we cannot reproduce it from what we have.`);
  console.log(`  Hybrid transactions from this account would all be refused (PqcKeyMismatchError),`);
  console.log(`  and re-registering a different key is not possible once one is set.`);
  console.log(`\n  → ASK THE FUNDER FOR ONE OF:`);
  console.log(`      a) the 24-word MNEMONIC  (best — gives the ML-DSA-87 key directly), or`);
  console.log(`      b) the QRC1-… PQC RECOVERY CODE to go with the private key, or`);
  console.log(`      c) have them simply SEND the QOR to our role addresses (docs/RUNBOOK.md)`);
  console.log(`         — then we need no key from them at all, which is the cleanest option.`);
  if (candidates.length === 0) console.log(`\n  (no local candidate key to compare — only the address was derivable)`);
  else console.log(`\n  (tried: ${candidates.map((c) => c.how).join("; ")})`);
}
console.log("");
