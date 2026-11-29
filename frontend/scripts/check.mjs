// npm run check -- N : re-runs every automated check for phases 0..N
import { spawnSync } from "node:child_process";

const n = Number(process.argv[2] ?? 18);
if (!Number.isInteger(n) || n < 1 || n > 18) {
  console.error("usage: npm run check -- <phase 1..18>");
  process.exit(2);
}
const run = (label, cmd, args) => {
  console.log(`\n▶ ${label}`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error(`\n✗ ${label} failed (checking phases 0..${n})`);
    process.exit(1);
  }
};

if (n >= 2) run("slop check", "node", ["scripts/slop-check.mjs"]);
if (n >= 4) run("unit tests", "npx", ["vitest", "run"]);
if (n >= 4) run("API contract", "node", ["scripts/contract.mjs", String(n)]);
run("type check + production build", "npx", ["next", "build"]);
console.log(`\n✓ phases 0..${n} pass`);
