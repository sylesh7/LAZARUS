// MOCK: an in-browser stand-in for services/api. It answers every route lib/api.ts calls and
// simulates the chain over time so the pages move: blocks every 1.3 s, heartbeats, checkpoints,
// batches that finalize, and the full kill → lease expired → takeover → resurrection sequence.
// State lives in memory (a page reload starts a fresh simulation); the owner keys registered
// through /owner are kept in localStorage so approvals keep verifying after a reload.
import { mldsa87 } from "@qorechain/pqc";
import { bytesToHex, hexToBytes, keccak256, toBytes, type Hex } from "viem";
import { ApiError } from "@/lib/api";
import { descendants, forgetRoots } from "@/lib/taint";
import { popDigest } from "@/lib/owner";
import type {
  ActionKind, AgentDetail, Approval, BatchRow, EvidenceLine, HostState, LzEvent, LzEventType, MemoryNodeView, MemoryResponse,
  Metrics, ReceiptVerification, SettlementReceipt, TimelineItem, VoiceReply,
} from "@/lib/types";
import {
  BASE_HEIGHT, BLOCK_MS, CATALOG, CONFIG, EXPLORER, HOSTS, OPERATOR_QOR, WATCHER_EVM, researchMemory, watcherMemory,
} from "./data";

// ───────────── helpers ─────────────
const T0 = Date.now();
const tipNow = () => BASE_HEIGHT + Math.floor((Date.now() - T0) / BLOCK_MS);
const timeOf = (h: number) => new Date(T0 + (h - BASE_HEIGHT) * BLOCK_MS).toISOString();
const rand = (n: number) => bytesToHex(crypto.getRandomValues(new Uint8Array(n)));
const cosmosTx = () => rand(32).slice(2).toUpperCase();
const evmTx = () => rand(32);
const uqor = (q: number) => BigInt(Math.round(q * 1e6));
const roleIdx = (r: string) => HOSTS.findIndex((h) => h.role === r);

const CLI_OWNER_HASH = keccak256(toBytes("mock/cli-owner-key")); // agents "created from the CLI"

// ───────────── events ─────────────
type Listener = (e: LzEvent) => void;
const listeners = new Set<Listener>();
const eventLog: LzEvent[] = [];
let evSeq = 0;
let live = false; // false while the seed history is generated: no events are emitted for it

export function subscribe(l: Listener, replay = 25) {
  for (const e of eventLog.slice(-replay)) l(e);
  listeners.add(l);
  return () => listeners.delete(l);
}
function emit(type: LzEventType, agentId: string | undefined, say: string, data: Record<string, unknown> = {}, h = tipNow()) {
  if (!live) return;
  const e: LzEvent = { id: `mock-${++evSeq}`, t: timeOf(h), type, agentId, say, data };
  eventLog.push(e);
  if (eventLog.length > 300) eventLog.shift();
  for (const l of listeners) l(e);
}

// ───────────── owners (persisted) ─────────────
type MockOwner = { ownerId: string; name: string; pubkey: Hex; keyHash: Hex };
const OWNERS_KEY = "lazarus.mock.owners";
const owners = (): MockOwner[] => {
  try {
    return JSON.parse(localStorage.getItem(OWNERS_KEY) ?? "[]");
  } catch {
    return [];
  }
};
const saveOwner = (o: MockOwner) => localStorage.setItem(OWNERS_KEY, JSON.stringify([...owners().filter((x) => x.ownerId !== o.ownerId), o]));
/** The seeded research agent belongs to whoever set up an owner on this device (so its controls can be tested). */
const localOwnerHash = () => (owners().at(-1)?.keyHash ?? CLI_OWNER_HASH) as Hex;

// ───────────── inbox, evidence, batches ─────────────
let inboxSeq = 0;
const evidence: EvidenceLine[] = [];
function addEvidence(kind: string, h: number, extra: Record<string, unknown> = {}, tx = cosmosTx()) {
  evidence.push({ t: timeOf(h), kind, txHash: tx, url: `${EXPLORER}/tx/${tx}`, height: h, ...extra });
  return tx;
}

type SimBatch = BatchRow & { sig: string; finalizeAt: number };
const batches: SimBatch[] = [];
const BATCH_EVERY = 25; // blocks between batches (≈ 32 s)
const FINALIZE_AFTER = 46; // mock window ≈ 60 s; the real testnet window is 3,600 s
let lastBatchEnd = 0;

// ───────────── agents ─────────────
type Phase = "running" | "dead" | "approving";
interface SimAgent {
  agentId: `0x${string}`;
  name: string;
  profile: "demo" | "steady";
  owner: () => Hex;
  wallet: `0x${string}`;
  walletUqor: bigint;
  hosts: { role: string; bond: bigint; slashed: boolean; downUntil?: number }[];
  holder: string;
  epoch: number;
  epochStart: number;
  leaseUntil: number;
  L: number;
  G: number;
  hbEvery: number;
  hbSeq: number;
  lastHb?: { seq: number; height: number; host: string };
  lastCp?: { id: string; seq: number; step: number; height: number };
  cpSeq: number;
  step: number;
  totalSteps: number;
  paused: boolean;
  retired: boolean;
  killedAt?: number; // height the holder was stopped
  killedRole?: string;
  phase: Phase;
  deadAt?: number;
  candidate?: string;
  resurrections: { newEpoch: string; oldHost: string; newHost: string; takeoverTx: string; height: string }[];
  nodes: MemoryNodeView[];
  memEpoch: number;
  skip: number[];
  suspicious: { nodeId: string; preview: string }[];
  timeline: TimelineItem[];
  processed: number;
  readyAt?: number; // genesis still running until this height
}
const agents: SimAgent[] = [];

function post(a: SimAgent, kind: string, posterRole: string, summary: string, h: number) {
  const seq = ++inboxSeq;
  a.timeline.push({ seq: String(seq), height: String(h), kind, posterRole, summary, blockUrl: `${EXPLORER}/block/${h}` });
  if (a.timeline.length > 400) a.timeline.shift();
  return seq;
}

function newAgent(p: {
  name: string; profile: "demo" | "steady"; owner: () => Hex; walletQor: number; totalSteps: number; nodes: MemoryNodeView[]; at: number; holder?: string;
}): SimAgent {
  const L = p.profile === "demo" ? 15 : 45;
  const a: SimAgent = {
    agentId: keccak256(toBytes(`lazarus-agent:${p.name}:${p.at}`)),
    name: p.name,
    profile: p.profile,
    owner: p.owner,
    wallet: rand(32) as `0x${string}`,
    walletUqor: uqor(p.walletQor),
    hosts: HOSTS.map((h) => ({ role: h.role, bond: uqor(5), slashed: false })),
    holder: p.holder ?? "HOST_A",
    epoch: 1,
    epochStart: p.at,
    leaseUntil: p.at + L,
    L,
    G: p.profile === "demo" ? 6 : 15,
    hbEvery: p.profile === "demo" ? 6 : 19,
    hbSeq: 0,
    cpSeq: 0,
    step: 0,
    totalSteps: p.totalSteps,
    paused: false,
    retired: false,
    phase: "running",
    resurrections: [],
    nodes: p.nodes,
    memEpoch: Math.max(1, ...p.nodes.map((n) => Number(n.mem ?? 1))),
    skip: [],
    suspicious: p.nodes.filter((n) => n.flags.includes("suspicious")).map((n) => ({ nodeId: n.id, preview: n.preview })),
    timeline: [],
    processed: p.at,
  };
  post(a, "GENESIS", "OPERATOR", `Agent ${p.name} registered on LazarusControl; ${HOSTS.length} hosts, threshold 3`, p.at);
  for (const h of HOSTS) post(a, "SHARD_DEAL", a.holder, `Wallet share sealed to ${h.role} with ML-KEM-1024`, p.at);
  return a;
}

const nextBackup = (a: SimAgent): string | undefined => {
  const n = a.hosts.length;
  const i = roleIdx(a.holder);
  for (let k = 1; k < n; k++) {
    const h = a.hosts[(i + k) % n];
    if (!h.slashed && h.role !== a.killedRole) return h.role;
  }
};

/** Advance one agent block by block up to height `to`. */
function advance(a: SimAgent, to: number) {
  for (let h = a.processed + 1; h <= to; h++) {
    a.processed = h;
    if (a.readyAt && h < a.readyAt) continue;
    if (a.readyAt && h === a.readyAt) {
      a.readyAt = undefined;
      a.epochStart = h;
      a.leaseUntil = h + a.L;
      emit("genesis", a.agentId, `Agent ${a.name} started on ${a.holder}, epoch 1.`, { holder: a.holder }, h);
    }
    for (const host of a.hosts) if (host.downUntil && h >= host.downUntil) host.downUntil = undefined;
    if (a.retired || a.paused) continue;

    if (a.phase === "running" && !a.killedRole) {
      if ((h - a.epochStart) % a.hbEvery === 0) heartbeat(a, h);
      continue;
    }
    if (a.phase === "running" && a.killedRole && h > a.leaseUntil) {
      a.phase = "dead";
      a.deadAt = h;
      emit("lease-expired", a.agentId, `${a.killedRole} stopped renewing. The lease ended at block ${a.leaseUntil.toLocaleString("en-US")}.`, { host: a.killedRole, leaseUntil: a.leaseUntil }, h);
      continue;
    }
    if (a.phase === "dead" && a.deadAt !== undefined && h >= a.deadAt + 2) {
      a.candidate = nextBackup(a);
      if (!a.candidate) continue;
      a.phase = "approving";
      post(a, "TAKEOVER_REQUEST", a.candidate, `${a.candidate} requests epoch ${a.epoch + 1}; ${a.killedRole}'s lease ended at ${a.leaseUntil}`, h);
      emit("takeover-requested", a.agentId, `${a.candidate} asked the other hosts to approve a takeover for epoch ${a.epoch + 1}.`, { candidate: a.candidate, newEpoch: a.epoch + 1 }, h);
      const approvers = a.hosts.filter((x) => x.role !== a.candidate && x.role !== a.killedRole && !x.slashed).slice(0, 3);
      approvers.forEach((ap, k) => {
        post(a, "APPROVAL", ap.role, `${ap.role} approves ${a.candidate} for epoch ${a.epoch + 1} (ML-DSA-87)`, h + 1);
        post(a, "SHARD_RELEASE", ap.role, `${ap.role} releases its wallet share to ${a.candidate}`, h + 1);
        emit("approval", a.agentId, `${ap.role} approved (${k + 1} of 3).`, { approver: ap.role, n: k + 1 }, h);
      });
      continue;
    }
    if (a.phase === "approving" && a.deadAt !== undefined && h >= a.deadAt + 5 && a.candidate) resurrect(a, h);
  }
}

function heartbeat(a: SimAgent, h: number) {
  a.hbSeq++;
  a.leaseUntil = h + a.L;
  a.lastHb = { seq: a.hbSeq, height: h, host: a.holder };
  post(a, "HEARTBEAT", a.holder, `epoch ${a.epoch} seq ${a.hbSeq}, lease to ${a.leaseUntil}`, h);
  emit("heartbeat", a.agentId, `${a.holder} renewed the lease to block ${a.leaseUntil.toLocaleString("en-US")}.`, { seq: a.hbSeq, host: a.holder, leaseUntil: a.leaseUntil }, h);
  if (a.hbSeq % 3 === 0) checkpoint(a, h);
}

function checkpoint(a: SimAgent, h: number) {
  if (a.step < a.totalSteps) a.step++;
  a.cpSeq++;
  const seq = post(a, "CHECKPOINT", a.holder, `checkpoint ${a.cpSeq}: step ${a.step}/${a.totalSteps}, ${a.nodes.length} memory nodes`, h);
  a.lastCp = { id: keccak256(toBytes(`cp:${a.agentId}:${seq}`)), seq: a.cpSeq, step: a.step, height: h };
  if (a.walletUqor > uqor(0.1) && a.step <= a.totalSteps && a.cpSeq % 2 === 0) a.walletUqor -= uqor(0.1); // bought a page
  emit("checkpoint", a.agentId, `Encrypted checkpoint ${a.cpSeq} at step ${a.step} of ${a.totalSteps}.`, { seq: a.cpSeq, step: a.step }, h);
}

function resurrect(a: SimAgent, h: number) {
  const oldHost = a.killedRole!;
  const newHost = a.candidate!;
  const tx = evmTx();
  a.epoch++;
  a.holder = newHost;
  a.epochStart = h;
  a.leaseUntil = h + a.L;
  a.phase = "running";
  a.resurrections.push({ newEpoch: String(a.epoch), oldHost, newHost, takeoverTx: tx, height: String(h) });
  const downHost = a.hosts.find((x) => x.role === oldHost);
  if (downHost) downHost.downUntil = h + 25; // the stopped host rejoins as a backup later
  a.wallet = rand(32) as `0x${string}`; // funds move to a freshly generated wallet
  post(a, "RESURRECTION", newHost, `epoch ${a.epoch - 1} → ${a.epoch}: ${oldHost} → ${newHost}, wallet moved, memory restored`, h);
  for (const x of a.hosts) post(a, "SHARD_DEAL", newHost, `Fresh share sealed to ${x.role}`, h);
  addEvidence("takeover", h, { agentId: a.agentId, epoch: a.epoch, from: oldHost, to: newHost }, tx);
  const secs = a.killedAt !== undefined ? +(((h - a.killedAt) * BLOCK_MS) / 1000).toFixed(1) : undefined;
  if (secs !== undefined) timing.push({ t: timeOf(h), agentId: a.agentId, tTakeoverSec: +(secs - 1.3).toFixed(1), tResumeSec: secs });
  resurrectionLog.push({ t: timeOf(h), agentId: a.agentId, epoch: a.epoch, oldHost, newHost, takeoverTx: tx });
  a.killedRole = undefined;
  a.killedAt = undefined;
  a.candidate = undefined;
  a.deadAt = undefined;
  emit("resurrected", a.agentId, `Back on ${newHost} in epoch ${a.epoch}${secs ? `, ${secs} s after ${oldHost} stopped` : ""}.`, { epoch: a.epoch, oldHost, newHost, tx }, h);
  heartbeat(a, h);
}

const timing: Metrics["timing"] = [];
const resurrectionLog: Record<string, unknown>[] = [];

// ───────────── batches ─────────────
function batchTick(h: number) {
  for (const b of batches) {
    if (b.status === "submitted" && h >= b.finalizeAt) {
      b.status = "finalized";
      b.finalizedAt = b.finalizeAt;
      emit("batch", undefined, `Batch ${b.index} finalized: no challenge inside the window.`, { index: b.index, status: "finalized" }, h);
    }
  }
  if (h % BATCH_EVERY === 0 && inboxSeq > lastBatchEnd) {
    const start = lastBatchEnd;
    const end = Math.min(inboxSeq, start + 64);
    const index = batches.length;
    const tx = cosmosTx();
    batches.push({
      index, status: "submitted", txCount: end - start, inboxStart: start, inboxEnd: end,
      stateRoot: rand(32).slice(2), withdrawalsRoot: "", submittedAt: h, finalizedAt: 0, sig: rand(64).slice(2), finalizeAt: h + FINALIZE_AFTER,
    });
    lastBatchEnd = end;
    addEvidence("batch-submit", h, { rollupId: CONFIG.rollupId, batchIndex: index, inboxEnd: end, anchored: true }, tx);
    emit("batch", undefined, `Batch ${index} submitted with an ML-DSA-87 anchor: inbox ${start}..${end}.`, { index, status: "submitted" }, h);
  }
}

// ───────────── the clock ─────────────
let clockHeight = 0;
function tick() {
  const to = tipNow();
  for (let h = clockHeight + 1; h <= to; h++) {
    for (const a of agents) advance(a, h);
    batchTick(h);
  }
  clockHeight = to;
}

// ───────────── seed: some history before "now" ─────────────
(function seed() {
  const start = BASE_HEIGHT - 520;
  clockHeight = start;
  addEvidence("pqc-register", start - 400, { role: "OPERATOR" });
  addEvidence("deploy-control", start - 380, { address: CONFIG.control }, evmTx());
  addEvidence("rollup-create", start - 360, { rollupId: CONFIG.rollupId, stakeQor: 10000 });
  addEvidence("submitter-bond", start - 350, { amountQor: 1000 });

  const research = newAgent({ name: "research-agent", profile: "demo", owner: localOwnerHash, walletQor: 4.2, totalSteps: 60, nodes: researchMemory(), at: start });
  const watcher = newAgent({ name: "price-watcher", profile: "steady", owner: () => CLI_OWNER_HASH, walletQor: 1.5, totalSteps: 40, nodes: watcherMemory(), at: start + 10, holder: "HOST_C" });
  agents.push(watcher, research); // /live shows the newest agent: the demo one (20 s lease)
  addEvidence("genesis", start, { agentId: research.agentId, name: research.name });
  addEvidence("genesis", start + 10, { agentId: watcher.agentId, name: watcher.name });

  // price-watcher's history: one takeover, and HOST_E caught as a clone and slashed
  const e = watcher.hosts.find((x) => x.role === "HOST_E")!;
  e.slashed = true;
  e.bond = 0n;
  addEvidence("equivocation-slash", start + 60, { agentId: watcher.agentId, epoch: 1, host: HOSTS[4].evm, seq: 9, reporter: WATCHER_EVM, slashedQor: 5 }, evmTx());
  // a forged batch from the ATTACKER, proven wrong by the watchtower
  for (let h = start + 1; h <= start + 140; h++) {
    for (const a of agents) advance(a, h);
    batchTick(h);
  }
  const forged: SimBatch = {
    index: batches.length, status: "rejected", txCount: 3, inboxStart: lastBatchEnd, inboxEnd: lastBatchEnd + 3,
    stateRoot: rand(32).slice(2), withdrawalsRoot: "", submittedAt: start + 141, finalizedAt: 0, sig: rand(64).slice(2), finalizeAt: Infinity,
  };
  batches.push(forged);
  addEvidence("forged-batch", start + 141, { batchIndex: forged.index, submitter: "ATTACKER" });
  addEvidence("fraud-challenge", start + 150, { batch: forged.index, challenger: "WATCHER", slashedQor: 1000 });
  clockHeight = start + 140;
  watcher.killedRole = "HOST_C";
  watcher.killedAt = start + 141;
  for (let h = start + 141; h <= BASE_HEIGHT; h++) {
    for (const a of agents) advance(a, h);
    batchTick(h);
  }
  clockHeight = BASE_HEIGHT;
  live = true;
  setInterval(tick, 500);
})();

// ───────────── views ─────────────
function hostState(a: SimAgent, role: string): HostState {
  const h = a.hosts.find((x) => x.role === role)!;
  if (h.role === a.killedRole || h.downUntil) return "DOWN";
  if (a.phase === "approving" && role === a.candidate) return "CANDIDATE";
  if (role === a.holder) return a.phase === "running" ? "HOLDER" : "FENCED";
  return "BACKUP";
}

function view(a: SimAgent): AgentDetail {
  const tip = tipNow();
  const holderIdx = roleIdx(a.holder);
  return {
    agentId: a.agentId,
    name: a.name,
    profile: a.profile,
    epoch: String(a.epoch),
    holderRole: a.holder,
    alive: !a.paused && !a.retired && a.phase === "running" && tip <= a.leaseUntil,
    paused: a.paused || a.retired,
    leaseUntil: String(a.leaseUntil),
    tip: String(tip),
    walletBalance: a.walletUqor.toString(),
    step: a.step,
    done: a.retired || a.step >= a.totalSteps,
    ownerKeyHash: a.owner(),
    hosts: a.hosts.map((h) => ({
      role: h.role,
      evm: HOSTS[roleIdx(h.role)].evm,
      state: hostState(a, h.role),
      bond: h.bond.toString(),
      slashed: h.slashed,
      rank: (roleIdx(h.role) - holderIdx + a.hosts.length) % a.hosts.length,
    })),
    wallet: a.wallet,
    threshold: 3,
    leaseBlocks: String(a.L),
    graceBlocks: String(a.G),
    lastHeartbeat: a.lastHb && { seq: String(a.lastHb.seq), height: String(a.lastHb.height), host: a.lastHb.host },
    lastCheckpoint: a.lastCp && { id: a.lastCp.id, seq: String(a.lastCp.seq), step: a.lastCp.step, height: String(a.lastCp.height) },
    resurrections: a.resurrections,
    suspicious: a.suspicious,
  };
}

const visible = () => agents.filter((a) => !a.readyAt);
function find(id: string): SimAgent {
  const a = agents.find((x) => x.agentId.toLowerCase() === id.toLowerCase() && !x.readyAt);
  if (!a) throw new ApiError(404, "no such agent");
  return a;
}

// ───────────── approvals ─────────────
type Pending = { ownerId: string; digest: Hex; run: () => Record<string, unknown> };
const pending = new Map<string, Pending>();
const tickets = new Map<string, string>();

function makeApproval(ownerId: string, describe: Record<string, unknown>, run: Pending["run"]): Approval {
  const o = owners().find((x) => x.ownerId === ownerId);
  if (!o) throw new ApiError(401, "Unknown owner. Set up this device again on /owner.");
  const approvalId = `ap-${rand(8).slice(2)}`;
  const digest = keccak256(toBytes(`mock-approval:${approvalId}:${JSON.stringify(describe)}`));
  pending.set(approvalId, { ownerId, digest, run });
  return {
    approvalId,
    digest,
    describe,
    webauthn: { challenge: rand(32).slice(2), rpId: location.hostname, userVerification: "required", allowCredentials: [], timeout: 60_000 },
  };
}

function ownerAction(a: SimAgent, kind: ActionKind, args: Record<string, string | string[]> = {}): Record<string, unknown> {
  const h = tipNow();
  const tx = cosmosTx();
  const say = (s: string) => emit("owner-action", a.agentId, s, { kind }, h);
  switch (kind) {
    case "pause":
      a.paused = true;
      post(a, "OWNER_ACTION", "OWNER", "PAUSE: no heartbeats, no takeover while paused", h);
      say(`The owner paused ${a.name}.`);
      break;
    case "resume":
      a.paused = false;
      a.epochStart = h;
      a.leaseUntil = h + a.L;
      post(a, "OWNER_ACTION", "OWNER", `RESUME: lease restarts at block ${h}`, h);
      say(`The owner resumed ${a.name}. The lease restarts at block ${h.toLocaleString("en-US")}.`);
      break;
    case "withdraw": {
      const amt = uqor(Number(args.amountQor));
      if (!(amt > 0n)) throw new ApiError(400, "amount must be positive");
      if (amt > a.walletUqor) throw new ApiError(400, "amount is more than the wallet holds");
      a.walletUqor -= amt;
      post(a, "OWNER_ACTION", "OWNER", `WITHDRAW ${Number(args.amountQor)} QOR to ${args.to}`, h);
      addEvidence("withdrawal-request", h, { agentId: a.agentId, to: args.to, amountQor: Number(args.amountQor) }, tx);
      emit("withdrawal", a.agentId, `${Number(args.amountQor)} QOR leaves the agent wallet for ${args.to}. It is paid on L1 once its batch finalizes.`, { to: args.to }, h);
      break;
    }
    case "retire": {
      a.retired = true;
      for (const x of a.hosts) x.bond = 0n;
      const etx = evmTx();
      addEvidence("retire", h, { agentId: a.agentId }, etx);
      say(`The owner retired ${a.name}. Host bonds were refunded.`);
      return { evmTx: etx };
    }
    case "rewind": {
      const srcs = (args.sources as string[]) ?? [];
      const gone = descendants(a.nodes, srcs);
      a.nodes = a.nodes.filter((n) => !gone.has(n.id));
      a.suspicious = a.suspicious.filter((s) => !gone.has(s.nodeId));
      if (srcs.includes("s4")) a.skip.push(7); // the forum page
      a.lastCp = { id: keccak256(toBytes(`cp:${a.agentId}:surgery:${h}`)), seq: ++a.cpSeq, step: a.step, height: h };
      post(a, "SURGERY", a.holder, `Surgical Rewind: ${gone.size} nodes removed`, h);
      emit("surgery", a.agentId, `Surgical Rewind removed ${gone.size} memory nodes that came from the flagged source.`, { removed: gone.size }, h);
      break;
    }
    case "forget": {
      const mem = String(args.mem);
      const gone = descendants(a.nodes, forgetRoots(a.nodes, mem));
      a.nodes = a.nodes.filter((n) => !gone.has(n.id));
      a.suspicious = a.suspicious.filter((s) => !gone.has(s.nodeId));
      a.lastCp = { id: keccak256(toBytes(`cp:${a.agentId}:forget:${h}`)), seq: ++a.cpSeq, step: a.step, height: h };
      post(a, "SURGERY", a.holder, `Forget memory epoch ${mem}: key shredded, ${gone.size} nodes removed`, h);
      emit("surgery", a.agentId, `Memory epoch ${mem} was forgotten: its key is shredded and ${gone.size} nodes are gone.`, { removed: gone.size }, h);
      break;
    }
  }
  return { tx };
}

// ───────────── voice ─────────────
function voice(text: string, agentId?: string): VoiceReply {
  const t = text.toLowerCase();
  const a = (agentId && agents.find((x) => x.agentId === agentId)) || visible()[0];
  const v = a && view(a);
  if (/kill|stop the host|crash/.test(t)) return { say: `Opening the Live page with the stop button for ${a?.name}.`, intent: "kill_host", proposal: { kind: "kill_host", agentId: a?.agentId } };
  if (/pause/.test(t)) return { say: `I can pause ${a?.name}. Approve it with Touch ID.`, intent: "pause", proposal: { kind: "pause", agentId: a?.agentId } };
  if (/resume/.test(t)) return { say: `I can resume ${a?.name}. Approve it with Touch ID.`, intent: "resume", proposal: { kind: "resume", agentId: a?.agentId } };
  if (/withdraw/.test(t)) return { say: "Open the agent page to choose the amount and recipient.", intent: "withdraw", proposal: { kind: "withdraw", agentId: a?.agentId } };
  if (/rewind|forget|memory/.test(t)) return { say: "Memory changes are made on the Memory tab, where you can see what they remove first.", intent: "explain" };
  if (/status|how|where|alive/.test(t) && v)
    return { say: `${v.name} is ${v.alive ? "alive" : v.paused ? "paused" : "between hosts"} on ${v.holderRole}, epoch ${v.epoch}, step ${v.step}.`, intent: "status" };
  return { say: "I can answer status questions, or open pause, resume, withdraw and the stop button for approval.", intent: "unknown" };
}

// ───────────── router ─────────────
type Init = { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal };
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockCall<T>(path: string, init?: Init): Promise<T> {
  await delay(120 + Math.random() * 180); // feel like a network call
  tick();
  const method = init?.method ?? "GET";
  const body = (init?.body ?? {}) as Record<string, any>;
  const [p, qs] = path.split("?");
  const seg = p.split("/").filter(Boolean); // ["v1", ...]
  const r = (x: unknown) => x as T;

  if (method === "GET") {
    if (p === "/v1/config") return r(CONFIG);
    if (p === "/v1/agents") return r(visible().map(view));
    if (seg[1] === "agents" && seg.length === 3) return r(view(find(seg[2])));
    if (seg[1] === "agents" && seg[3] === "memory") {
      const a = find(seg[2]);
      const res: MemoryResponse = { checkpointId: a.lastCp?.id, epoch: String(a.epoch), memEpoch: String(a.memEpoch), step: a.step, done: a.step >= a.totalSteps, skip: a.skip, nodes: a.nodes };
      return r(res);
    }
    if (seg[1] === "agents" && seg[3] === "timeline") {
      const limit = Number(new URLSearchParams(qs).get("limit") ?? 100);
      return r(find(seg[2]).timeline.slice(-limit).reverse());
    }
    if (p === "/v1/batches") return r(batches.map(({ sig: _s, finalizeAt: _f, ...b }) => b));
    if (seg[1] === "receipts" && seg[2]) {
      const b = batches.find((x) => x.index === Number(seg[2]));
      if (!b) throw new ApiError(404, "no such batch");
      if (b.status !== "finalized") throw new ApiError(409, `Batch ${b.index} is ${b.status}; receipts exist for finalized batches only.`);
      const receipt = receiptOf(b);
      return r({ receipt, verification: verify(receipt) });
    }
    if (p === "/v1/metrics") {
      const m: Metrics = { resurrections: resurrectionLog, timing, liveResurrectionGate: timing.length ? { at: timing.at(-1)!.t, tResumeSec: timing.at(-1)!.tResumeSec } : null };
      return r(m);
    }
    if (p === "/v1/evidence") return r([...evidence].reverse());
    if (p === "/v1/catalog") return r(CATALOG);
    if (seg[1] === "reports") throw new ApiError(404, "no such report");
  }

  if (method === "POST") {
    if (p === "/v1/owner/register/options") {
      const name = String(body.name ?? "").trim();
      if (name.length < 2 || name.length > 40) throw new ApiError(400, "name must be 2–40 characters");
      const ticket = `tk-${rand(8).slice(2)}`;
      tickets.set(ticket, name);
      return r({
        ticket,
        options: {
          challenge: rand(32).slice(2), rp: { name: "LAZARUS", id: location.hostname },
          user: { id: rand(16).slice(2), name, displayName: name }, pubKeyCredParams: [{ type: "public-key", alg: -7 }],
          authenticatorSelection: { residentKey: "required", userVerification: "required" }, timeout: 60_000,
        },
      });
    }
    if (p === "/v1/owner/register/verify") {
      const name = tickets.get(body.ticket);
      if (!name) throw new ApiError(400, "unknown or expired ticket");
      tickets.delete(body.ticket);
      const pub = hexToBytes(body.ownerPubkey as Hex);
      if (pub.length !== 2592) throw new ApiError(400, "owner key must be ML-DSA-87 (2,592 bytes)");
      if (!mldsa87.verify(pub, hexToBytes(popDigest(body.response.id)), hexToBytes(body.popSig as Hex)))
        throw new ApiError(400, "proof of possession does not verify");
      const keyHash = keccak256(pub);
      const ownerId = `owner-${keyHash.slice(2, 10)}`;
      saveOwner({ ownerId, name, pubkey: body.ownerPubkey, keyHash });
      return r({ ownerId, ownerKeyHash: keyHash });
    }
    if (p === "/v1/actions/prepare") {
      const a = find(body.agentId);
      const kind = body.kind as ActionKind;
      if (a.owner() !== owners().find((o) => o.ownerId === body.ownerId)?.keyHash) throw new ApiError(403, "This agent belongs to another owner.");
      return r(makeApproval(body.ownerId, { action: kind, agent: a.name, epoch: a.epoch, ...(body.args ?? {}) }, () => ownerAction(a, kind, body.args)));
    }
    if (p === "/v1/agents/prepare") {
      const o = owners().find((x) => x.ownerId === body.ownerId);
      if (agents.some((x) => x.name === body.name)) throw new ApiError(409, "An agent with this name exists");
      return r(
        makeApproval(body.ownerId, { action: "create", name: body.name, profile: body.profile, pages: body.pages, depositQor: body.depositQor }, () => {
          const h = tipNow();
          const a = newAgent({
            name: body.name, profile: body.profile, owner: () => (o?.keyHash ?? CLI_OWNER_HASH) as Hex, walletQor: Number(body.depositQor),
            totalSteps: Math.max(3, (body.pages as number[]).length * 2), nodes: [], at: h,
          });
          a.readyAt = h + 6; // genesis runs in the background (about 8 s)
          agents.push(a);
          const etx = evmTx();
          addEvidence("genesis", h, { agentId: a.agentId, name: a.name }, etx);
          return { evmTx: etx, agentId: a.agentId };
        }),
      );
    }
    if (p === "/v1/approvals/submit") {
      const ap = pending.get(body.approvalId);
      if (!ap) throw new ApiError(404, "approval expired or already used");
      const o = owners().find((x) => x.ownerId === ap.ownerId);
      if (!o || !mldsa87.verify(hexToBytes(o.pubkey), hexToBytes(ap.digest), hexToBytes(body.ownerSig as Hex)))
        throw new ApiError(401, "The ML-DSA-87 owner signature does not verify.");
      pending.delete(body.approvalId);
      return r({ ok: true, result: ap.run() });
    }
    if (p === "/v1/receipts/verify") return r(verify(body.receipt as SettlementReceipt));
    if (p === "/v1/demo/kill") {
      const a = find(body.agentId);
      const v = view(a);
      if (!v.alive) throw new ApiError(409, a.paused ? "The agent is paused: there is no holder to stop." : "The agent is between hosts. Wait for the takeover to finish.");
      a.killedRole = a.holder;
      a.killedAt = tipNow();
      emit("owner-action", a.agentId, `${a.holder} was stopped from the Live page. Its lease runs out at block ${a.leaseUntil.toLocaleString("en-US")}.`, { kind: "kill" });
      return r({ killed: a.holder, at: new Date().toISOString() });
    }
    if (p === "/v1/voice/intent") return r(voice(String(body.text ?? ""), body.agentId));
  }
  throw new ApiError(404, `mock: no route for ${method} ${p}`);
}

// ───────────── receipts ─────────────
function receiptOf(b: SimBatch): SettlementReceipt {
  return {
    version: 1, chainId: CONFIG.chainId, rollupId: CONFIG.rollupId, layerId: CONFIG.rollupId, batchIndex: b.index, creator: OPERATOR_QOR,
    algorithm: "ML-DSA-87", stateRoot: b.stateRoot, layerHeight: b.inboxEnd, mainChainHeight: b.submittedAt, anchoredAt: b.submittedAt,
    pqcSignature: b.sig, batchStateRoot: b.stateRoot,
  };
}

function verify(x: SettlementReceipt): ReceiptVerification {
  const b = batches.find((y) => y.index === Number(x?.batchIndex));
  const checks = {
    rollupLayerBinding: x?.rollupId === CONFIG.rollupId && x?.layerId === CONFIG.rollupId,
    batchStateRoot: !!b && x.batchStateRoot === b.stateRoot && x.stateRoot === b.stateRoot,
    anchorOnChain: !!b && b.status !== "rejected" && Number(x.mainChainHeight) === b.submittedAt,
    creatorAuthority: x?.creator === OPERATOR_QOR,
    pqcSignature: !!b && x.pqcSignature === b.sig,
    chainBinding: (x?.chainId ?? CONFIG.chainId) === CONFIG.chainId,
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  return { valid: failed.length === 0, mode: "chain", checks, ...(failed.length ? { reason: `failed: ${failed.join(", ")}` } : {}) };
}

