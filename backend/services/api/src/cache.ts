/**
 * A tiny TTL memo for the read API.
 *
 * D34. Every page in the console re-ran the full computation behind its data,
 * and navigating back to a page you had already seen re-ran it again. The
 * expensive part is not the network: `observe()` VERIFIES ML-DSA-87 SIGNATURES
 * on every heartbeat in the feed, which is CPU-bound post-quantum crypto, and
 * `/v1/agents` does that for every agent. Parallelising the host fan-out took a
 * request from 31s to ~8s, but 8s on every navigation still makes the console
 * feel broken and would make a demo unwatchable.
 *
 * The data behind these endpoints changes at chain speed — a heartbeat every
 * ~15s, a checkpoint less often — so recomputing it per request buys nothing.
 * A few seconds of staleness is invisible in the UI and is already the case
 * anyway, because the browser polls on its own interval.
 *
 * Concurrent callers share one in-flight computation rather than each starting
 * their own: without that, the first page load of a console that fetches
 * several endpoints at once would start several identical expensive jobs.
 */
interface Entry<T> {
  at: number;
  value?: T;
  inFlight?: Promise<T>;
}

const entries = new Map<string, Entry<unknown>>();

/** Clear one key, or everything. Call after a write that changes what reads see. */
export function invalidate(key?: string): void {
  if (key === undefined) entries.clear();
  else entries.delete(key);
}

/** Recompute `key` in the background, leaving the old value readable meanwhile. */
async function refresh<T>(key: string, fn: () => Promise<T>): Promise<void> {
  const prev = entries.get(key) as Entry<T> | undefined;
  if (prev?.inFlight) return;
  const inFlight = fn();
  entries.set(key, { at: prev?.at ?? 0, value: prev?.value, inFlight } as Entry<unknown>);
  try {
    const value = await inFlight;
    entries.set(key, { at: Date.now(), value });
  } catch {
    // Keep serving the last good value; try again on the next read.
    if (prev?.value !== undefined) entries.set(key, { at: prev.at, value: prev.value });
    else entries.delete(key);
  }
}

/**
 * Run `fn` for `key`, reusing a result younger than `ttlMs` and joining a
 * computation already in flight. A failure is never cached: the next caller
 * retries rather than being served an error for the rest of the window.
 */
export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = entries.get(key) as Entry<T> | undefined;

  if (hit?.inFlight) {
    // A refresh is already running. If we have ANY previous value, answer with
    // it now instead of waiting — the whole point is that a page never blocks.
    if (hit.value !== undefined) return hit.value;
    return hit.inFlight;
  }
  if (hit && hit.value !== undefined) {
    if (now - hit.at < ttlMs) return hit.value;
    // Stale-while-revalidate: hand back the value we have and refresh behind
    // the request. Without this, every navigation back to a page the user had
    // already opened paid the full cost again — which is exactly what made the
    // console feel broken, since the cost is ML-DSA signature verification
    // over the whole feed, not a slow network.
    void refresh(key, fn).catch(() => {});
    return hit.value;
  }

  const inFlight = (async () => {
    try {
      const value = await fn();
      entries.set(key, { at: Date.now(), value });
      return value;
    } catch (err) {
      // Keep the previous good value if there is one — a stale agent list is a
      // better answer than a 500 while the chain hiccups — but do not extend
      // its age, so the next request tries again.
      if (hit?.value !== undefined) {
        entries.set(key, { at: hit.at, value: hit.value });
        return hit.value;
      }
      entries.delete(key);
      throw err;
    }
  })();

  entries.set(key, { at: hit?.at ?? 0, value: hit?.value, inFlight } as Entry<unknown>);
  try {
    return await inFlight;
  } finally {
    const e = entries.get(key) as Entry<T> | undefined;
    if (e?.inFlight === inFlight) entries.set(key, { at: e.at, value: e.value });
  }
}
