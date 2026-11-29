"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Calls `fn` now and then every `ms` while the tab is visible. Keeps the last good data on errors.
 * Pass `key` to restart (e.g. a route param). `ms = 0` fetches once.
 */
export function usePoll<T>(fn: () => Promise<T>, ms: number, key: unknown = null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (document.visibilityState === "visible" || data === undefined) {
        try {
          const d = await fnRef.current();
          if (!alive) return;
          setData(d);
          setError(undefined);
        } catch (e) {
          if (alive) setError(e as Error);
        } finally {
          if (alive) setLoading(false);
        }
      }
      if (alive && ms > 0) timer = setTimeout(tick, ms);
    };
    tick();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, key, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { data, error, loading, refresh };
}
