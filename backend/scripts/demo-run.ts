/**
 * `pnpm demo:run` — the recorded run. One pass produces every claim in the
 * README with a transaction behind it.
 *
 * Preconditions (it checks them and stops rather than half-running):
 *   pnpm api · pnpm hosts:local · pnpm content · pnpm operator · pnpm watchtower
 * and every spending role above its budget floor.
 *
 * The fraud and clone demos are deliberately NOT here: they each cost a 1,000
 * QOR bond and a permanently slashed host, so they are run once, by hand
 * (`pnpm attack:bad-batch`, `pnpm attack:clone`), and their evidence is picked
 * up by the pack.
 */
import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import { listAgents } from "@lazarus/core/genesis";
import { HOST_ROLES, account } from "@lazarus/core/env";
import { makeRest } from "@lazarus/core/rest";
import { floorFor } from "@lazarus/core/budget";
import { uqorToQor } from "@lazarus/core/bytes";

const sh = (cmd: string, args: string[]) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { shell: SHELL, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
};
const wait = (ms: number, why: string) => {
  console.log(`\n… ${Math.round(ms / 1000)} s — ${why}`);
  return new Promise((r) => setTimeout(r, ms));
};

// Preflight. A demo that dies half way through leaves an agent burning QOR.
const api = process.env.LZ_API_URL ?? "http://127.0.0.1:7300";
if (!(await fetch(`${api}/health`).then((r) => r.ok).catch(() => false))) throw new Error(`API not up on ${api} — pnpm api`);
const rest = makeRest();
for (const r of [...HOST_ROLES, "OPERATOR"] as const) {
  const a = await account(r);
  const bal = BigInt(await rest.getBalance(a.cosmos).catch(() => "0"));
  const floor = floorFor(r) ?? 0n;
  console.log(`${r}: ${uqorToQor(bal)} (floor ${uqorToQor(floor)})`);
  if (bal < floor) throw new Error(`${r} is below its budget floor — pnpm pay OPERATOR ${r} <QOR> --send`);
}

// 0. a fresh agent for the recording (demo profile: 20 s lease, fast takeovers)
sh("pnpm", ["genesis", "--name", "lazarus-demo", "--profile", "demo", "--deposit", "5"]);
const agent = listAgents().at(-1)!;
console.log(`\nsubject: ${agent.name} ${agent.agentId}`);

// 1. let it do a few steps so there is work to lose
await wait(90_000, "the agent buys pages and checkpoints");

// 2. kill the holder through the same path as the public button
sh("pnpm", ["-s", "tsx", "scripts/kill-holder.ts", agent.agentId]);

// 3. gate 25 kills the CURRENT holder again and measures that resurrection
sh("pnpm", ["gate", "25", "--redo", "p25-resurrection"]);

// 4. surgical rewind of the poisoned source
const audit = spawnSync("pnpm", ["-s", "owner:audit", agent.agentId], { shell: SHELL, encoding: "utf8" });
if (audit.status !== 0) throw new Error(audit.stderr || audit.stdout);
const snap = JSON.parse(audit.stdout.slice(audit.stdout.indexOf("{")));
const bad = snap.nodes.find((x: any) => (x.flags ?? []).includes("suspicious"));
if (bad) {
  sh("pnpm", ["owner", "--agent", agent.agentId, "--action", "rewind", "--sources", bad.id]);
  await wait(60_000, "the holder applies the rewind and re-checkpoints");
  sh("pnpm", ["gate", "28"]);
} else {
  console.log("\n! no suspicious source in this agent's memory — skipping the rewind leg");
}

// 5. the owner withdraws earnings to L1
sh("pnpm", ["owner", "--agent", agent.agentId, "--action", "withdraw", "--amount", "1"]);

// 6. a settlement receipt for the latest batch
sh("pnpm", ["receipt", "--latest"]);

// 7. stop spending
sh("pnpm", ["owner", "--agent", agent.agentId, "--action", "pause"]);
console.log("\nDemo run complete. Next: pnpm evidence:pack, then pnpm gate 34.");
console.log("The withdrawal needs the 3,600 s challenge window before pnpm gate 17.");
