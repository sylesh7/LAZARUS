import { existsSync, mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { generateMnemonic } from "@qorechain/sdk";
import { HOME, KEYS_FILE, ROLES } from "@lazarus/core/env";

if (existsSync(KEYS_FILE)) {
  console.error(`${KEYS_FILE} already exists. Refusing to overwrite (that would lose funded accounts).`);
  process.exit(1);
}
mkdirSync(HOME, { recursive: true, mode: 0o700 });
const lines = ["# LAZARUS role mnemonics — NEVER commit, NEVER share. 24 words each.", ""];
for (const r of ROLES) lines.push(`LZ_${r}_MNEMONIC="${generateMnemonic(256)}"`);
writeFileSync(KEYS_FILE, lines.join("\n") + "\n", { mode: 0o600 });
chmodSync(KEYS_FILE, 0o600);
console.log(`Wrote ${ROLES.length} role mnemonics to ${KEYS_FILE} (mode 600).`);
console.log("Back this file up OFFLINE now (password manager / encrypted USB).");
