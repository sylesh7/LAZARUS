/**
 * `pnpm funder:scan` — find WHERE the funder's QOR actually is.
 *
 * deriveUnifiedAccount uses the eth-native path m/44'/60'/0'/0/{i}. A wallet
 * created as a cosmos-native account uses m/44'/118'/0'/0/{i} and has a totally
 * different qor1 address from the same words. This scans both coin types across
 * several indices and prints every address with a non-zero balance.
 *
 * Read-only. Prints addresses and balances, never secrets.
 */
import { deriveEvmAccount, deriveNativeAccount, deriveUnifiedAccount } from "@qorechain/sdk";
import { RestClient } from "@qorechain/rdk";
import { NET } from "@lazarus/core/env";
import { uqorToQor } from "@lazarus/core/bytes";
import { politeFetch } from "@lazarus/core/polite";

const mnemonic = process.env.LZ_FUNDER_MNEMONIC?.trim();
if (!mnemonic) {
  console.error("Set LZ_FUNDER_MNEMONIC in backend/.env first.");
  process.exit(1);
}
const INDICES = Number(process.env.LZ_SCAN_INDICES ?? 8);

const rest = new RestClient(NET.rest, { fetch: politeFetch as any });
const bal = async (addr: string) => BigInt(await rest.getBalance(addr).catch(() => "0"));

interface Hit { how: string; cosmos: string; evm?: string; amount: bigint }
const hits: Hit[] = [];
const rows: string[] = [];

console.log(`\nScanning ${INDICES} indices on two coin types for the funder mnemonic…\n`);

for (let i = 0; i < INDICES; i++) {
  const u = await deriveUnifiedAccount(mnemonic, i);
  const a = await bal(u.cosmos);
  rows.push(`  eth-native  m/44'/60'/0'/0/${i}   ${u.cosmos}  ${uqorToQor(a).padStart(16)}`);
  if (a > 0n) hits.push({ how: `unified / eth-native, index ${i}`, cosmos: u.cosmos, evm: u.evm, amount: a });
}

for (let i = 0; i < INDICES; i++) {
  const n = await deriveNativeAccount(mnemonic, { accountIndex: i });
  const a = await bal(n.address);
  rows.push(`  cosmos      m/44'/118'/0'/0/${i}  ${n.address}  ${uqorToQor(a).padStart(16)}`);
  if (a > 0n) hits.push({ how: `cosmos-native (coin type 118), index ${i}`, cosmos: n.address, amount: a });
}

for (let i = 0; i < 3; i++) {
  const e = await deriveEvmAccount(mnemonic, { accountIndex: i });
  const a = await bal(e.address);
  rows.push(`  evm-only    m/44'/60'/0'/0/${i}   ${e.address}  ${uqorToQor(a).padStart(16)}`);
  if (a > 0n) hits.push({ how: `evm-derived, index ${i}`, cosmos: e.address, amount: a });
}

console.log(rows.join("\n"));

console.log(`\n${"=".repeat(78)}`);
if (hits.length === 0) {
  console.log(`NO FUNDS FOUND on any scanned path.

That means one of:
  1. the mnemonic is not the wallet holding the 15k QOR,
  2. the funds are on a different chain/network than ${NET.chainId},
  3. the wallet uses a path outside coin type 60/118 and index 0-${INDICES - 1}.

Ask the funder for the qor1… ADDRESS the 15k is sitting in, then we can check it
directly (a read needs no key) and confirm the mnemonic matches it.`);
} else {
  console.log(`FOUND ${hits.length} funded account(s):\n`);
  for (const h of hits) {
    console.log(`  ${h.how}`);
    console.log(`     native  ${h.cosmos}`);
    if (h.evm) console.log(`     evm     ${h.evm}`);
    console.log(`     balance ${uqorToQor(h.amount)}\n`);
  }
  const total = hits.reduce((n, h) => n + h.amount, 0n);
  console.log(`  total ${uqorToQor(total)}`);
  const unified = hits.find((h) => h.how.startsWith("unified"));
  if (unified) {
    const idx = unified.how.match(/index (\d+)/)?.[1];
    console.log(`\n  → Set LZ_FUNDER_INDEX=${idx} in backend/.env, then: pnpm funder:check`);
  } else {
    console.log(`\n  → The funds are NOT on the eth-native path our code uses.
     Sweeping from a cosmos-native path needs a different signer; tell me and
     I will add it, or have the funder send from their wallet UI instead.`);
  }
}
console.log("");
