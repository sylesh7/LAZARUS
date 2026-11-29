// MOCK: stands in for `new EventSource(`${API}/v1/events`)`. It delivers the simulated events from
// server.ts as named events, the same shape the real SSE stream sends (event: <type>, data: <json>).
import { subscribe } from "./server";

type Handler = (m: MessageEvent<string>) => void;

class MockEventSource {
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private handlers = new Map<string, Set<Handler>>();
  private unsubscribe?: () => void;
  private closed = false;

  constructor() {
    setTimeout(() => {
      if (this.closed) return;
      this.onopen?.();
      this.unsubscribe = subscribe((e) => {
        const m = new MessageEvent<string>(e.type, { data: JSON.stringify(e) });
        for (const h of this.handlers.get(e.type) ?? []) h(m);
      });
    }, 150);
  }

  addEventListener(type: string, h: Handler) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(h);
  }

  close() {
    this.closed = true;
    this.unsubscribe?.();
  }
}

export const mockEventSource = () => new MockEventSource() as unknown as EventSource;
