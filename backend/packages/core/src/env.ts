import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { deriveUnifiedAccount, type UnifiedAccount } from "@qorechain/sdk";

/**
 * Load `backend/.env` into process.env BEFORE any setting below is read.
 *
 * DEVIATION (D6): the build doc expects every LZ_ and QORE_ setting to be
 * exported in the shell (`export LZ_PEER_TOKEN=...`). Nothing in the repo ever
 * read `.env`, so a value put there was silently ignored and every default
 * applied instead. One file is easier to run and to hand to the other dev, so
 * we read it here. Values already present in the real environment WIN, so a
 * systemd unit or `LZ_X=1 pnpm ...` still overrides the file (Phase 33 relies
 * on that).
 *
 * No dependency: `dotenv` is not in the doc's lockfile and this is 15 lines.
 */
function loadDotEnv(): void {
  // this file is packages/core/src/env.ts → the workspace root is three up
  const file = new URL("../../../.env", import.meta.url).pathname;
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Z_][A-Z_0-9]*$/.test(key)) continue;
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (val === "") continue; // an empty value means "use the default"
    if (process.env[key] === undefined) process.env[key] = val;
  }
}
loadDotEnv();

export const NET = {
  name: "testnet" as const,
  chainId: process.env.QORE_CHAIN_ID || "qorechain-diana",
  evmChainId: Number(process.env.QORE_EVM_CHAIN_ID || 9800),
  rest: process.env.QORE_REST || "https://api-testnet.qore.host",
  rpc: process.env.QORE_RPC || "https://rpc-testnet.qore.host",
  evm: process.env.QORE_EVM || "https://evm-testnet.qore.host",
  explorer: "https://explore.qore.network",
};

export const ROLLUP_ID = process.env.LZ_ROLLUP_ID || "lazarus-1";

export const HOME = process.env.LAZARUS_HOME || join(homedir(), ".lazarus");
export const KEYS_FILE = join(HOME, "keys.env");
export const STATE_DIR = join(HOME, "state");
export const EVIDENCE_FILE = join(HOME, "evidence.ndjson");
export const DEPLOYMENTS_FILE = join(HOME, "deployments.json");

export const ROLES = [
  "OPERATOR",
  "HOST_A",
  "HOST_B",
  "HOST_C",
  "HOST_D",
  "HOST_E",
  "WATCHER",
  "ATTACKER",
  "PROVIDER",
  "OWNER",
] as const;
export type Role = (typeof ROLES)[number];
export const HOST_ROLES = ["HOST_A", "HOST_B", "HOST_C", "HOST_D", "HOST_E"] as const;
export type HostRole = (typeof HOST_ROLES)[number];

/** Reads ~/.lazarus/keys.env, refusing a file that group/others can read. */
export function readKeyFile(): Record<string, string> {
  if (!existsSync(KEYS_FILE)) throw new Error(`No key file at ${KEYS_FILE}. Create it with: pnpm keys:new`);
  const mode = statSync(KEYS_FILE).mode & 0o777;
  if (mode & 0o077) throw new Error(`${KEYS_FILE} must be mode 600 (run: chmod 600 ${KEYS_FILE})`);
  const out: Record<string, string> = {};
  for (const line of readFileSync(KEYS_FILE, "utf8").split("\n")) {
    const m = line.match(/^\s*(LZ_[A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

export function mnemonicOf(role: Role): string {
  const m = readKeyFile()[`LZ_${role}_MNEMONIC`];
  if (!m) throw new Error(`LZ_${role}_MNEMONIC missing from ${KEYS_FILE}`);
  return m;
}

const cache = new Map<Role, UnifiedAccount>();

/** The unified (eth-native) account of a role: one key on both lanes + its ML-DSA-87 key. */
export async function account(role: Role): Promise<UnifiedAccount> {
  const hit = cache.get(role);
  if (hit) return hit;
  const acc = await deriveUnifiedAccount(mnemonicOf(role), 0);
  cache.set(role, acc);
  return acc;
}

export function stateDir(...parts: string[]): string {
  const p = join(STATE_DIR, ...parts);
  mkdirSync(p, { recursive: true });
  return p;
}

const replacer = (_k: string, v: unknown) =>
  typeof v === "bigint" ? { $big: v.toString() } : v instanceof Uint8Array ? { $hex: Buffer.from(v).toString("hex") } : v;
const reviver = (_k: string, v: any) =>
  v && typeof v === "object" && "$big" in v ? BigInt(v.$big) : v && typeof v === "object" && "$hex" in v ? Uint8Array.from(Buffer.from(v.$hex, "hex")) : v;

/** Atomic JSON write (tmp + rename); bigint and Uint8Array survive a round trip. */
export function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(value, replacer, 2));
  renameSync(tmp, path);
}

export function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"), reviver) as T;
}
