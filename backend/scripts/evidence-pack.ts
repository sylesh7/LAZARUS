/**
 * `pnpm evidence:pack` — turn ~/.lazarus/evidence.ndjson into evidence/EVIDENCE.md
 * plus a copy of the raw lines. Every headline claim in the README links here,
 * and every row here links to a transaction on the explorer.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EVIDENCE_FILE, NET, stateDir } from "@lazarus/core/env";

const out = join(process.cwd(), "evidence");
mkdirSync(out, { recursive: true });
const read = (f: string) =>
  existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];

const lines = read(EVIDENCE_FILE);
const byKind = new Map<string, any[]>();
for (const l of lines) byKind.set(l.kind, [...(byKind.get(l.kind) ?? []), l]);

const metrics = read(join(stateDir("metrics"), "resurrection-timing.ndjson"));
const secs = metrics.map((m) => Number(m.tResumeSec)).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
const takeovers = metrics.map((m) => Number(m.tTakeoverSec)).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
const med = (xs: number[]) => (xs.length ? xs[Math.floor(xs.length / 2)] : NaN);
const n = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : "—");
const resurrections = read(join(stateDir("metrics"), "resurrections.ndjson"));

let md = `# LAZARUS — Evidence\n\nNetwork: ${NET.chainId} (EVM chain ${NET.evmChainId}). Every row links to the transaction on the explorer.\n\n`;
md += `Generated ${new Date().toISOString()} from ${lines.length} recorded transactions across ${byKind.size} kinds.\n\n`;
md += `## Resurrection timing\n\n`;
if (secs.length) {
  md += `Measured runs: **${secs.length}**. Kill → the new holder's first checkpoint: median **${n(med(secs))} s** (min ${n(secs[0])}, max ${n(secs.at(-1)!)}).\n`;
  if (takeovers.length) md += `Kill → takeover recorded on chain: median **${n(med(takeovers))} s** (min ${n(takeovers[0])}, max ${n(takeovers.at(-1)!)}).\n`;
} else {
  md += `No measured run recorded yet (run \`pnpm gate 25 --redo p25-resurrection\`).\n`;
}
md += `\nTotal resurrections observed by hosts: **${resurrections.length}** (\`~/.lazarus/state/metrics/resurrections.ndjson\`).\n\n`;

for (const [kind, rows] of [...byKind.entries()].sort()) {
  md += `## ${kind}  ·  ${rows.length}\n\n| when | tx | details |\n|---|---|---|\n`;
  for (const r of rows.slice(-10)) {
    const { t, kind: _k, txHash, url, ...rest } = r;
    md += `| ${t} | [${String(txHash).slice(0, 12)}…](${url ?? `${NET.explorer}/tx/${txHash}`}) | \`${JSON.stringify(rest).slice(0, 160)}\` |\n`;
  }
  md += "\n";
}
writeFileSync(join(out, "EVIDENCE.md"), md);
writeFileSync(join(out, "evidence.ndjson"), lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
console.log(`wrote ${join(out, "EVIDENCE.md")} (${lines.length} entries, ${byKind.size} kinds)`);
