"use client";
import type { LzEvent } from "@/lib/types";
import { Badge, Empty, type Tone } from "@/components/ui";
import { clock } from "@/lib/format";

const TONE: Partial<Record<LzEvent["type"], Tone>> = {
  heartbeat: "muted",
  checkpoint: "info",
  "lease-expired": "warn",
  "takeover-requested": "warn",
  approval: "info",
  resurrected: "ok",
  surgery: "signal",
  "owner-action": "signal",
  slash: "bad",
  incident: "warn",
  genesis: "ok",
};

export function EventFeed({ events, limit = 25, hideHeartbeats = false }: { events: LzEvent[]; limit?: number; hideHeartbeats?: boolean }) {
  const list = (hideHeartbeats ? events.filter((e) => e.type !== "heartbeat") : events).slice(0, limit);
  if (!list.length) return <Empty title="No events yet.">Events appear here as the chain records them.</Empty>;
  return (
    <ul className="feed" aria-live="polite">
      {list.map((e) => (
        <li key={e.id}>
          <span className="mono xs dim">{clock(e.t)}</span>
          <span>
            <Badge tone={e.type === "batch" && String(e.data.status) === "rejected" ? "bad" : TONE[e.type]}>{e.type}</Badge>
          </span>
          <span className="say">{e.say}</span>
        </li>
      ))}
    </ul>
  );
}
