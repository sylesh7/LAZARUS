// node scripts/contract.mjs <phase>
const API = (process.env.NEXT_PUBLIC_LZ_API ?? process.env.LZ_API ?? "http://localhost:7300").replace(/\/$/, "");
const upto = Number(process.argv[2] ?? 18);

const get = async (p) => {
  const r = await fetch(API + p);
  if (!r.ok) throw new Error(`${p} → HTTP ${r.status}`);
  return r.json();
};
const post = async (p, body) => {
  const r = await fetch(API + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const hex32 = (v) => typeof v === "string" && /^0x[0-9a-f]{64}$/i.test(v);
const isStrNum = (v) => typeof v === "string" && /^-?\d+$/.test(v);
const keys = (o, ks, where) => ks.forEach((k) => must(k in o, `${where}: missing "${k}"`));

const CHECKS = [
  [4, "config", async () => {
    const c = await get("/v1/config");
    keys(c, ["chainId", "evmChainId", "rollupId", "control", "explorer", "hosts"], "config");
    must(c.hosts.length === 5, `config.hosts: expected 5, got ${c.hosts.length}`);
  }],
  [4, "agents list", async () => {
    const a = await get("/v1/agents");
    must(Array.isArray(a), "agents not an array");
    if (a.length) keys(a[0], ["agentId", "name", "epoch", "holderRole", "alive", "paused", "leaseUntil", "tip", "walletBalance"], "agent");
  }],
  [4, "batches", async () => {
    const b = await get("/v1/batches");
    must(Array.isArray(b), "batches not an array");
    if (b.length) keys(b[0], ["index", "status", "txCount", "inboxStart", "inboxEnd", "stateRoot", "submittedAt", "finalizedAt"], "batch");
  }],
  [4, "metrics", async () => keys(await get("/v1/metrics"), ["resurrections", "timing", "liveResurrectionGate"], "metrics")],
  [4, "evidence", async () => must(Array.isArray(await get("/v1/evidence")), "evidence not an array")],
  [4, "events (SSE)", async () => {
    const ctl = new AbortController();
    const r = await fetch(API + "/v1/events", { signal: ctl.signal });
    const ct = r.headers.get("content-type") ?? "";
    ctl.abort();
    must(ct.startsWith("text/event-stream"), `events content-type ${ct}`);
  }],
  [7, "agent detail", async () => {
    const a = await get("/v1/agents");
    must(a.length > 0, "no agents: run genesis first (backend P23)");
    const d = await get(`/v1/agents/${a.at(-1).agentId}`);
    keys(d, ["ownerKeyHash", "hosts", "wallet", "threshold", "leaseBlocks", "graceBlocks", "resurrections", "suspicious"], "agent detail");
    must(hex32(d.ownerKeyHash), "ownerKeyHash missing: apply F0");
    must(d.hosts.length === 5, "expected 5 hosts");
    must(isStrNum(d.tip) && isStrNum(d.leaseUntil), "tip/leaseUntil must be numeric strings");
  }],
  [10, "catalog", async () => {
    const c = await get("/v1/catalog");
    keys(c, ["provider", "priceUqor", "pages"], "catalog");
    must(c.pages.length > 0, "catalog has no pages");
  }],
  [11, "memory", async () => {
    const a = await get("/v1/agents");
    const m = await get(`/v1/agents/${a.at(-1).agentId}/memory`);
    must(Array.isArray(m.nodes), "memory.nodes not an array");
    if (m.nodes.length) keys(m.nodes[0], ["id", "kind", "parents", "preview", "flags", "step"], "memory node");
  }],
  [12, "timeline", async () => {
    const a = await get("/v1/agents");
    const t = await get(`/v1/agents/${a.at(-1).agentId}/timeline?limit=5`);
    must(Array.isArray(t), "timeline not an array");
    if (t.length) keys(t[0], ["seq", "height", "kind", "posterRole", "summary"], "timeline item");
  }],
  [13, "receipt", async () => {
    const b = await get("/v1/batches");
    const ok = b.find((x) => x.status !== "rejected");
    must(ok, "no non-rejected batch yet");
    const r = await get(`/v1/receipts/${ok.index}`);
    keys(r, ["receipt", "verification"], "receipt response");
    keys(r.verification, ["valid", "mode", "checks"], "verification");
  }],
  [16, "voice", async () => {
    const r = await post("/v1/voice/intent", { text: "how is my agent?" });
    must(r.status === 200 && typeof r.body.say === "string", "voice status intent failed");
    const w = await post("/v1/voice/intent", { text: "withdraw my earnings" });
    must(w.body.intent === "withdraw" && w.body.proposal, "withdraw must come back as a proposal");
  }],
];

let failed = 0;
for (const [phase, name, fn] of CHECKS) {
  if (phase > upto) continue;
  try {
    await fn();
    console.log(`  ✓ [F${phase}] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ [F${phase}] ${name}: ${e.message}`);
  }
}
if (failed) process.exit(1);
