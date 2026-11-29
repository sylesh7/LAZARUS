"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { API } from "@/lib/api";
import { EVENT_TYPES, type LzEvent } from "@/lib/types";
import { MOCK } from "@/mock"; // MOCK: remove with the mock/ folder

type Listener = (e: LzEvent) => void;
type State = { events: LzEvent[]; connected: boolean; subscribe: (l: Listener) => () => void };
const Ctx = createContext<State>({ events: [], connected: false, subscribe: () => () => {} });
const KEEP = 300;

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<LzEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const seen = useRef(new Set<string>());
  const listeners = useRef(new Set<Listener>());

  useEffect(() => {
    let es: EventSource | undefined;
    let closed = false;
    const open = (src: EventSource) => {
      if (closed) return src.close();
      es = src;
      wire(src);
    };
    // MOCK: the next line opens the simulated stream; without the mock it is just open(new EventSource(...)).
    if (MOCK) import("@/mock/eventsource").then((m) => open(m.mockEventSource()));
    else open(new EventSource(`${API}/v1/events`));
    return () => {
      closed = true;
      es?.close();
    };
  }, []);

  function wire(es: EventSource) {
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource reconnects by itself
    const onEvent = (m: MessageEvent<string>) => {
      let e: LzEvent;
      try {
        e = JSON.parse(m.data);
      } catch {
        return;
      }
      if (seen.current.has(e.id)) return;
      seen.current.add(e.id);
      setEvents((prev) => [e, ...prev].slice(0, KEEP));
      for (const l of listeners.current) l(e);
    };
    for (const t of EVENT_TYPES) es.addEventListener(t, onEvent as EventListener);
  }

  const subscribe = (l: Listener) => {
    listeners.current.add(l);
    return () => {
      listeners.current.delete(l);
    };
  };
  return <Ctx.Provider value={{ events, connected, subscribe }}>{children}</Ctx.Provider>;
}

/** All recent events (newest first), optionally for one agent. */
export function useEvents(agentId?: string) {
  const s = useContext(Ctx);
  const events = agentId ? s.events.filter((e) => !e.agentId || e.agentId.toLowerCase() === agentId.toLowerCase()) : s.events;
  return { events, connected: s.connected };
}

/** Run `fn` for every new event (not for the initial replay order guarantees; only arrival order). */
export function useOnEvent(fn: Listener) {
  const s = useContext(Ctx);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => s.subscribe((e) => ref.current(e)), [s]);
}
