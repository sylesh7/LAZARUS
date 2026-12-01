// Side-effect import: env.ts runs loadDotEnv(), and MIN_GAP_MS below is read at
// module load — without this, a module graph that reaches polite.ts first would
// use the built-in default and ignore backend/.env. See D11.
import "./env.js";

/**
 * fetch for the public QoreChain endpoints: requests from one process are spaced
 * (≈7 req/s), and 429/5xx/network errors are retried with exponential backoff,
 * honouring Retry-After. Every REST read in LAZARUS goes through it (fact F34).
 */
const MIN_GAP_MS = Number(process.env.LZ_MIN_GAP_MS ?? 140);
const MAX_TRIES = 6;
let nextSlot = 0;

async function slot(): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, nextSlot);
  nextSlot = at + MIN_GAP_MS;
  if (at > now) await new Promise((r) => setTimeout(r, at - now));
}

/**
 * Count REST calls per endpoint shape when LZ_TRACE_FETCH=1.
 *
 * Every read is spaced 140ms, so the number of calls IS the latency: a request
 * making 2,000 of them cannot finish in under ~5 minutes no matter how it is
 * parallelised, because `Promise.all` only queues behind the same spacer.
 */
const TRACE = process.env.LZ_TRACE_FETCH === "1";
const counts = new Map<string, number>();
const shape = (u: string) =>
  u.replace(/^https?:\/\/[^/]+/, "").replace(/0x[0-9a-fA-F]+/g, ":hex").replace(/\/\d+/g, "/:n");
if (TRACE) {
  setInterval(() => {
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    console.error(`[fetch-trace] total=${total}`);
    for (const [k, n] of top) console.error(`[fetch-trace]   ${n}\t${k}`);
  }, 15_000).unref();
}

export async function politeFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (TRACE) counts.set(shape(url), (counts.get(shape(url)) ?? 0) + 1);
  const headers = { "User-Agent": "lazarus/0.1", ...((init.headers as Record<string, string>) ?? {}) };
  let wait = 1000;
  for (let attempt = 1; ; attempt++) {
    await slot();
    let res: Response | undefined;
    try {
      res = await fetch(url, { ...init, headers });
    } catch (e) {
      if (attempt >= MAX_TRIES) throw e;
    }
    if (res && res.status !== 429 && res.status < 500) return res;
    if (res && attempt >= MAX_TRIES) return res;
    const ra = Number(res?.headers.get("retry-after"));
    await new Promise((r) => setTimeout(r, ra > 0 ? ra * 1000 : wait));
    wait = Math.min(wait * 2, 30_000);
  }
}

export async function getJson<T = any>(url: string): Promise<{ status: number; body: T }> {
  const r = await politeFetch(url, { headers: { accept: "application/json" } });
  const body = (await r.json().catch(() => ({}))) as T;
  return { status: r.status, body };
}
