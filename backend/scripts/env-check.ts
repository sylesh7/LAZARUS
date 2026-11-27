/**
 * `pnpm env:check` — is the environment complete enough for phase N?
 *
 * Prints every setting LAZARUS reads, its resolved value (secrets masked), the
 * phase that first needs it, and whether anything is actually missing. Read-only.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { NET, HOME, KEYS_FILE, ROLES, ROLLUP_ID, readKeyFile } from "@lazarus/core/env";

type Need = "ok" | "you" | "opt";
interface Row {
  key: string;
  phase: number;
  need: Need;
  secret?: boolean;
  fallback?: string;
  what: string;
}

const ROWS: Row[] = [
  { key: "QORE_REST", phase: 1, need: "ok", fallback: NET.rest, what: "Diana REST" },
  { key: "QORE_RPC", phase: 1, need: "ok", fallback: NET.rpc, what: "Diana RPC" },
  { key: "QORE_EVM", phase: 1, need: "ok", fallback: NET.evm, what: "Diana EVM RPC" },
  { key: "QORE_CHAIN_ID", phase: 1, need: "ok", fallback: NET.chainId, what: "cosmos chain id" },
  { key: "QORE_EVM_CHAIN_ID", phase: 1, need: "ok", fallback: String(NET.evmChainId), what: "EVM chain id" },
  { key: "LAZARUS_HOME", phase: 1, need: "ok", fallback: HOME, what: "state/keys dir" },
  { key: "LZ_MIN_GAP_MS", phase: 1, need: "ok", fallback: "140", what: "REST spacing (~7 req/s)" },
  { key: "LZ_GAS_PRICE", phase: 3, need: "ok", fallback: "0.15", what: "uqor per gas" },
  { key: "LZ_ROLLUP_ID", phase: 12, need: "ok", fallback: "lazarus-1", what: "our rollup id" },
  { key: "LZ_OPERATOR_ROUND_MS", phase: 15, need: "ok", fallback: "15000", what: "batcher round" },
  { key: "LZ_BATCH_GAP_MS", phase: 15, need: "ok", fallback: "30000", what: "min gap between batches" },
  { key: "LZ_PEER_TOKEN", phase: 18, need: "you", secret: true, what: "host-to-host bearer token (>=16 chars, SAME on every host)" },
  { key: "LZ_HOST_TICK_MS", phase: 18, need: "ok", fallback: "2000", what: "host loop" },
  { key: "LZ_HB_MS", phase: 20, need: "ok", fallback: "8000", what: "heartbeat interval" },
  { key: "LZ_FENCE_MARGIN", phase: 20, need: "ok", fallback: "3", what: "self-fence margin (blocks)" },
  { key: "LZ_GAS_POST", phase: 20, need: "ok", fallback: "700000", what: "gas per inbox post" },
  { key: "LZ_LLM", phase: 21, need: "ok", fallback: "mock", what: '"mock" or "anthropic"' },
  { key: "ANTHROPIC_API_KEY", phase: 21, need: "opt", secret: true, what: "only if LZ_LLM=anthropic" },
  { key: "LZ_MODEL", phase: 21, need: "ok", fallback: "claude-sonnet-5-5", what: "LLM model" },
  { key: "LZ_CONTENT_PORT", phase: 21, need: "ok", fallback: "7200", what: "content service port" },
  { key: "LZ_CONTENT_URL", phase: 21, need: "ok", fallback: "http://127.0.0.1:7200", what: "content service url" },
  { key: "LZ_ALLOW_DIE", phase: 25, need: "you", what: "MUST be 1 or the resurrection demo cannot kill the holder" },
  { key: "LZ_API_PORT", phase: 30, need: "ok", fallback: "7300", what: "owner API port" },
  { key: "LZ_API_URL", phase: 30, need: "ok", fallback: "http://127.0.0.1:7300", what: "owner API url" },
  { key: "LZ_RP_ID", phase: 30, need: "ok", fallback: "localhost", what: "WebAuthn RP id (real domain in P33)" },
  { key: "LZ_ORIGIN", phase: 30, need: "ok", fallback: "http://localhost:5173", what: "frontend origin (real domain in P33)" },
  { key: "LZ_KILL_COOLDOWN_S", phase: 31, need: "ok", fallback: "90", what: "public kill rate limit" },
];

const upTo = Number(process.argv[2] ?? 34);
const mask = (v: string) => (v.length <= 8 ? "*".repeat(v.length) : `${v.slice(0, 4)}…${v.slice(-2)} (${v.length} chars)`);

console.log(`\nLAZARUS environment — checking everything needed up to phase ${upTo}\n`);
console.log(`  .env           ${existsSync(".env") ? `present (mode ${(statSync(".env").mode & 0o777).toString(8)})` : "MISSING"}`);
console.log(`  keys.env       ${existsSync(KEYS_FILE) ? `present (mode ${(statSync(KEYS_FILE).mode & 0o777).toString(8)})` : "MISSING — run pnpm keys:new"}`);
try {
  const k = readKeyFile();
  const missing = ROLES.filter((r) => !k[`LZ_${r}_MNEMONIC`]);
  console.log(`  role mnemonics ${missing.length === 0 ? `all ${ROLES.length} present` : `MISSING: ${missing.join(", ")}`}`);
} catch (e) {
  console.log(`  role mnemonics ${(e as Error).message}`);
}
console.log(`  rollup id      ${ROLLUP_ID}`);

const problems: string[] = [];
console.log(`\n  P   KEY                      VALUE                                      WHAT`);
console.log(`  ─── ──────────────────────── ────────────────────────────────────────── ────────────────────────────`);
for (const r of ROWS.filter((r) => r.phase <= upTo).sort((a, b) => a.phase - b.phase || a.key.localeCompare(b.key))) {
  const raw = process.env[r.key];
  const set = raw !== undefined && raw !== "";
  let shown: string;
  if (set) shown = r.secret ? mask(raw!) : raw!;
  else if (r.fallback !== undefined) shown = `(default ${r.fallback})`;
  else shown = "— NOT SET —";

  let flag = " ";
  if (!set && r.need === "you") {
    flag = "!";
    problems.push(`P${r.phase}  ${r.key} — ${r.what}`);
  } else if (!set && r.need === "opt") {
    flag = "?";
  }
  if (r.key === "LZ_PEER_TOKEN" && set && raw!.length < 16) {
    flag = "!";
    problems.push(`P${r.phase}  ${r.key} is shorter than 16 chars — peerToken() will throw`);
  }
  if (r.key === "LZ_LLM" && (raw ?? "mock") === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    problems.push(`P21 LZ_LLM=anthropic but ANTHROPIC_API_KEY is empty — makeLLM() will throw`);
  }
  console.log(`${flag} ${String(r.phase).padStart(2)}  ${r.key.padEnd(24)} ${shown.padEnd(42)} ${r.what}`);
}

console.log("");
if (problems.length === 0) {
  console.log(`  ✅ nothing missing for phases 0–${upTo}.`);
} else {
  console.log(`  ⚠️  ${problems.length} thing(s) to fix in backend/.env:\n`);
  for (const p of problems) console.log(`     ${p}`);
}
console.log(`\n  ( ! = required and missing · ? = optional and unset · blank = fine )`);
console.log(`  Not settings, but still needed: faucet QOR (P1+), 13,180 QOR to OPERATOR/WATCHER/ATTACKER (P12+),`);
console.log(`  a VPS and a domain (P33 only). Host URLs live in ~/.lazarus/hosts.json, not .env.\n`);
