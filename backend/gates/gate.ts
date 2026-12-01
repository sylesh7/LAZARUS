import { SHELL } from "@lazarus/core/platform";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { STATE_DIR } from "@lazarus/core/env";
import { parseGateArgs } from "./args.js";
import type { Check, GateCtx } from "./types.js";

const GATE_DIR = join(STATE_DIR, "gates");

function savedPath(id: string) {
  return join(GATE_DIR, `${id}.json`);
}

async function loadChecks(phase: number): Promise<Check[]> {
  const file = new URL(`./checks/p${String(phase).padStart(2, "0")}.ts`, import.meta.url);
  if (!existsSync(file)) return [];
  const mod = (await import(file.href)) as { checks?: Check[] };
  return mod.checks ?? [];
}

function runVitest(files: string[]): boolean {
  const r = spawnSync("pnpm", ["exec", "vitest", "run", ...files], { shell: SHELL, stdio: "inherit" });
  return r.status === 0;
}

async function main() {
  const args = parseGateArgs(process.argv.slice(2));
  mkdirSync(GATE_DIR, { recursive: true });
  const results: { phase: number; id: string; kind: string; status: string }[] = [];
  let failed = false;

  for (let p = 0; p <= args.upTo; p++) {
    const ctx: GateCtx = { phase: p, log: (m) => console.log(`    [p${p}] ${m}`) };
    for (const c of await loadChecks(p)) {
      if (args.unitOnly && c.kind !== "unit") {
        results.push({ phase: p, id: c.id, kind: c.kind, status: "skipped" });
        continue;
      }
      console.log(`\n▶ p${p} ${c.id} (${c.kind}) — ${c.title}`);
      try {
        if (c.kind === "unit") {
          if (!runVitest(c.files ?? [])) throw new Error("vitest failed");
        } else if (c.kind === "read") {
          await c.run!(ctx);
        } else {
          const path = savedPath(c.id);
          if (existsSync(path) && !args.redo.has(c.id)) {
            const saved = JSON.parse(readFileSync(path, "utf8"));
            if (c.verify) await c.verify(ctx, saved);
            ctx.log(`verified saved result from ${saved.at ?? "earlier run"}`);
          } else {
            const out = (await c.run!(ctx)) ?? {};
            writeFileSync(path, JSON.stringify({ ...out, at: new Date().toISOString() }, null, 2));
          }
        }
        results.push({ phase: p, id: c.id, kind: c.kind, status: "PASS" });
      } catch (e) {
        failed = true;
        console.error(`  ✗ ${c.id}: ${(e as Error)?.message ?? e}`);
        results.push({ phase: p, id: c.id, kind: c.kind, status: "FAIL" });
      }
    }
  }

  console.log("\n=========== GATE SUMMARY ===========");
  for (const r of results) console.log(`p${String(r.phase).padStart(2, "0")}  ${r.status.padEnd(7)} ${r.kind.padEnd(4)} ${r.id}`);
  console.log(failed ? `\nGATE ${args.upTo}: RED` : `\nGATE ${args.upTo}: GREEN`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
