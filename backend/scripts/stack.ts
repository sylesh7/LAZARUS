/**
 * Run the whole backend on Windows, macOS or Linux.
 *
 *   pnpm stack:check                  read-only preflight; starts nothing
 *   pnpm stack:up --only-machine      start everything in the background
 *   pnpm stack:host HOST_D            restart ONE host after a kill
 *   pnpm stack:status | stack:logs | stack:down
 *
 * Two mistakes here cannot be undone, so `up` refuses both:
 *  - the same host keys live on two machines: conflicting heartbeats look like a clone and the
 *    bond is slashed for good. Needs --only-machine, and watches the inbox before starting.
 *  - an existing agent with no host state on this machine: its checkpoint blobs and sealed seed
 *    are not on chain, so a takeover here could not restore it. --new-agents skips this check
 *    when you are about to create a fresh agent and every old one is skipped.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, closeSync, rmSync } from "node:fs";
import { createConnection } from "node:net";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HOST_ROLES, KEYS_FILE, readJson, readKeyFile, ROLES, ROLLUP_ID, STATE_DIR, writeJson, DEPLOYMENTS_FILE } from "@lazarus/core/env";
import { listAgents } from "@lazarus/core/genesis";
import { loadPeers, PEERS_FILE, peerToken } from "@lazarus/core/peers";
import { IS_WIN } from "@lazarus/core/platform";
import { makeRest } from "@lazarus/core/rest";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LOGS = join(ROOT, "logs");
const PIDS = join(STATE_DIR, "stack.json");
const LOADER = pathToFileURL(join(ROOT, "node_modules", "tsx", "dist", "loader.mjs")).href;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(`--${f}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Pids = Record<string, number>;
const pids = () => readJson<Pids>(PIDS, {});
const tag = (name: string) => `--lz-stack=${name}`;

/** True only if `pid` is OUR process: pids are reused, so the command line must carry our tag. */
function running(name: string, pid: number): boolean {
  try {
    process.kill(pid, 0);
    const line = IS_WIN
      ? execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(pid)}').CommandLine`], { encoding: "utf8", windowsHide: true })
      : execFileSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf8" });
    return line.includes(tag(name));
  } catch {
    return false;
  }
}

const open = (port: number) =>
  new Promise<boolean>((res) => {
    const s = createConnection({ port, host: "127.0.0.1" });
    const done = (v: boolean) => (s.destroy(), res(v));
    s.setTimeout(1500, () => done(false));
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
  });

const CONTENT = Number(process.env.LZ_CONTENT_PORT ?? 7200);
const API = Number(process.env.LZ_API_PORT ?? 7300);
/** An open port is not enough: a service replaying its ledger accepts connections but cannot answer. */
const answers = (port: number, path: string) =>
  fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(3000) }).then(() => true, () => false);

interface Svc { name: string; dir: string; args: string[]; port?: number; path?: string }
const services = (): Svc[] => [
  { name: "content", dir: "content", args: [], port: CONTENT, path: "/catalog" },
  { name: "api", dir: "api", args: [], port: API, path: "/health" },
  { name: "watchtower", dir: "watchtower", args: [] },
  { name: "operator", dir: "operator", args: [] },
  ...HOST_ROLES.map((r) => ({ name: r, dir: "host", args: ["--role", r], port: loadPeers()[r].port, path: "/status" })),
];

function start(s: Svc) {
  mkdirSync(LOGS, { recursive: true });
  const fd = openSync(join(LOGS, `${s.name}.log`), "a");
  // node directly (no pnpm/tsx wrapper), so the pid we record is the service itself
  const p = spawn(process.execPath, ["--import", LOADER, "src/main.ts", ...s.args, tag(s.name)], {
    cwd: join(ROOT, "services", s.dir),
    detached: true,
    windowsHide: true,
    stdio: ["ignore", fd, fd],
    env: process.env,
  });
  closeSync(fd);
  p.unref();
  writeJson(PIDS, { ...pids(), [s.name]: p.pid! });
  console.log(`  started ${s.name} (pid ${p.pid})`);
}

const skipped = () => new Set((process.env.LZ_SKIP_AGENTS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
const activeAgents = () => {
  const skip = skipped();
  return listAgents().filter((a) => !skip.has(a.name.toLowerCase()) && !skip.has(a.agentId.toLowerCase()));
};

function localProblems(): string[] {
  const bad: string[] = [];
  const attempt = (what: string, fn: () => void) => {
    try {
      fn();
    } catch (e: any) {
      bad.push(`${what}: ${e?.message ?? e}`);
    }
  };
  attempt("keys", () => {
    const k = readKeyFile();
    const missing = ROLES.filter((r) => !k[`LZ_${r}_MNEMONIC`]);
    if (missing.length) throw new Error(`${KEYS_FILE} has no mnemonic for ${missing.join(", ")}`);
  });
  if (!existsSync(DEPLOYMENTS_FILE)) bad.push(`missing ${DEPLOYMENTS_FILE}`);
  if (!existsSync(PEERS_FILE)) bad.push(`missing ${PEERS_FILE} (run: pnpm hosts:init)`);
  attempt("peer token", () => void peerToken());
  if (process.env.LZ_ALLOW_DIE !== "1") bad.push("LZ_ALLOW_DIE is not 1: the kill demo cannot run");

  const agents = activeAgents();
  console.log(`  agents to run: ${agents.map((a) => a.name).join(", ") || "none"}   skipped: ${[...skipped()].join(", ") || "none"}`);
  if (agents.length) {
    const blobs = HOST_ROLES.reduce((n, r) => {
      const d = join(STATE_DIR, `host-${r}`, "blobs");
      return n + (existsSync(d) ? readdirSync(d).length : 0);
    }, 0);
    console.log(`  checkpoint blobs on this machine: ${blobs}`);
    if (blobs === 0 && !flag("new-agents"))
      bad.push(`no host state here, so ${agents.map((a) => a.name).join(", ")} could not be restored. Stop the other machine and copy its state/host-* folders into ${STATE_DIR}, or skip these agents (LZ_SKIP_AGENTS) and create a new one`);
  } else if (!flag("new-agents")) {
    bad.push("no agent to run. Add --new-agents if you are about to create one");
  }
  return bad;
}

/** Nobody else may be posting. A 25 s heartbeat cannot hide inside 45 s. */
async function inboxIsQuiet(): Promise<boolean> {
  const api = makeRest();
  const before = BigInt((await api.getInbox(ROLLUP_ID)).headSequence);
  console.log("  watching the inbox for 45 s, in case another machine is posting…");
  await sleep(45_000);
  const after = BigInt((await api.getInbox(ROLLUP_ID)).headSequence);
  console.log(`  inbox ${before} → ${after}`);
  return after === before;
}

async function preflight(): Promise<boolean> {
  console.log("==> preflight");
  const bad = localProblems();
  if (existsSync(PEERS_FILE))
    for (const s of services()) if (s.port && (await open(s.port))) bad.push(`port ${s.port} (${s.name}) is already in use`);
  for (const [n, p] of Object.entries(pids())) if (running(n, p)) bad.push(`${n} is already running (pid ${p}); run pnpm stack:down`);
  if (!bad.length && !(await inboxIsQuiet()))
    bad.push("the inbox moved: another machine may be running these hosts. Stop it there first (pause the agent, then shut down) and try again");
  for (const b of bad) console.log(`  ✗ ${b}`);
  console.log(bad.length ? "  NOT READY: nothing was started" : "  ready");
  return bad.length === 0;
}

async function status() {
  const p = pids();
  for (const s of services()) {
    const alive = p[s.name] !== undefined && running(s.name, p[s.name]);
    const up = s.port ? alive && (await answers(s.port, s.path!)) : alive;
    console.log(`  ${s.name.padEnd(11)} ${String(s.port ?? "").padEnd(5)} ${up ? "up" : alive ? "starting" : "DOWN"}`);
    if (!alive && p[s.name] !== undefined) {
      const f = join(LOGS, `${s.name}.log`);
      const last = existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").at(-1) : undefined;
      if (last) console.log(`              ${last.slice(0, 200)}`);
    }
  }
}

async function down() {
  const mine = Object.entries(pids()).filter(([n, p]) => running(n, p));
  for (const [, p] of mine) {
    // Unix gets a chance to clean up. Windows has no SIGTERM for a detached process, and the
    // services already persist atomically as they go, so ending the tree is safe there.
    if (IS_WIN) try { execFileSync("taskkill", ["/PID", String(p), "/T", "/F"], { stdio: "ignore" }); } catch {}
    else try { process.kill(p, "SIGTERM"); } catch {}
  }
  for (let i = 0; i < 12 && mine.some(([n, p]) => running(n, p)); i++) await sleep(1000);
  for (const [n, p] of mine) if (running(n, p)) try { process.kill(p, "SIGKILL"); } catch {}
  await sleep(500);
  const left = mine.filter(([n, p]) => running(n, p));
  if (left.length) {
    console.log(`  STILL RUNNING: ${left.map(([n, p]) => `${n} (${p})`).join(", ")}`);
    process.exitCode = 1;
    return;
  }
  // a hard stop cannot release the operator's own lock; its owner is gone, so it is stale
  if (mine.some(([n]) => n === "operator")) rmSync(join(STATE_DIR, "operator", "operator.pid"), { force: true });
  writeJson(PIDS, {});
  console.log(`  stopped ${mine.length} service(s). Agents are NOT paused by this.`);
}

async function logs() {
  const at = new Map<string, number>();
  for (;;) {
    for (const f of existsSync(LOGS) ? readdirSync(LOGS).filter((x) => x.endsWith(".log")) : []) {
      const buf = readFileSync(join(LOGS, f));
      let from = at.get(f) ?? Math.max(0, buf.length - 2000);
      if (from > buf.length) from = 0;
      if (buf.length > from) process.stdout.write(buf.subarray(from).toString("utf8").split("\n").filter(Boolean).map((l) => `[${f.slice(0, -4)}] ${l}\n`).join(""));
      at.set(f, buf.length);
    }
    await sleep(1000);
  }
}

switch (cmd) {
  case "check":
    if (!(await preflight())) process.exitCode = 1;
    break;
  case "up": {
    if (!flag("only-machine")) {
      console.log("Refusing to start. Confirm no other machine is running these host keys, then add --only-machine.");
      process.exitCode = 1;
      break;
    }
    if (!(await preflight())) {
      process.exitCode = 1;
      break;
    }
    console.log("==> starting");
    for (const s of services()) start(s);
    console.log("==> waiting for every service to answer (a first start downloads the inbox and can take 10 minutes)");
    for (const s of services()) {
      if (!s.port) continue;
      for (let i = 0; i < 900 && !(await answers(s.port, s.path!)) && running(s.name, pids()[s.name]); i += 3) await sleep(3000);
    }
    await status();
    break;
  }
  case "host": {
    const s = services().find((x) => x.dir === "host" && x.name === rest[0]);
    if (!s) throw new Error(`usage: pnpm stack:host ${HOST_ROLES.join("|")}`);
    const others = services().filter((x) => x.dir === "host" && x.name !== s.name);
    const p = pids();
    if (!others.some((o) => p[o.name] && running(o.name, p[o.name]))) throw new Error("no other host of this stack is running here; use stack:up");
    if (await open(s.port!)) throw new Error(`${s.name} is already up on port ${s.port}`);
    start(s);
    for (let i = 0; i < 120 && !(await answers(s.port!, s.path!)) && running(s.name, pids()[s.name]); i++) await sleep(1000);
    await status();
    break;
  }
  case "status":
    await status();
    break;
  case "logs":
    await logs();
    break;
  case "down":
    await down();
    break;
  default:
    console.log("usage: pnpm stack:check | stack:up --only-machine | stack:host HOST_X | stack:status | stack:logs | stack:down");
    process.exitCode = 1;
}
