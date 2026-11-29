"use client";
import { useState } from "react";
import type { AgentDetail } from "@/lib/types";
import { Badge } from "@/components/ui";
import { agentStatus, leaseText } from "@/lib/status";
import { blocksLeft, qor } from "@/lib/format";
import { useOnEvent } from "@/hooks/useEvents";

export function StatusBadge({ agent }: { agent: AgentDetail }) {
  const s = agentStatus(agent);
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** Remaining lease as a row of LEDs, one per block: all lit at a fresh heartbeat, dark at expiry. */
export function LeaseBar({ agent }: { agent: AgentDetail }) {
  const total = Math.max(1, Number(agent.leaseBlocks) || 1);
  const left = blocksLeft(agent.leaseUntil, agent.tip);
  const lit = agent.paused ? 0 : Math.max(0, Math.min(total, left));
  const tone = agent.paused ? "" : left < 0 ? "bad" : left <= Math.ceil(total / 4) ? "warn" : "";
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="leds" data-tone={tone || undefined} role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={lit} aria-label="Lease remaining">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} data-on={i < lit || undefined} data-edge={(tone === "warn" && i === lit - 1) || undefined} />
        ))}
      </div>
      <span className="xs muted">{leaseText(agent)}</span>
    </div>
  );
}

/** Pulses once for every heartbeat event of this agent. */
export function Heartbeat({ agentId, alive }: { agentId: string; alive: boolean }) {
  const [n, setN] = useState(0);
  useOnEvent((e) => {
    if (e.type === "heartbeat" && e.agentId?.toLowerCase() === agentId.toLowerCase()) setN((x) => x + 1);
  });
  return <span key={n} className={`pulse ${alive ? (n ? "beat" : "") : "warn"}`} aria-label={alive ? "Heartbeating" : "No heartbeat"} />;
}

/** The five hosts on one line; each one's light shows its state (holder lit green). */
export function HostStrip({ agent }: { agent: AgentDetail }) {
  return (
    <div className="lineup">
      {agent.hosts.map((h) => (
        <div key={h.role} data-state={h.state} data-slashed={h.slashed || undefined}>
          <span className="role">{h.role}</span>
          <span className="state">{h.slashed ? "Slashed" : h.state === "HOLDER" ? "Holder" : cap(h.state)}</span>
          <span className="sub">
            {h.state === "HOLDER" ? "holds the lease" : `rank ${h.rank}`} · bond {qor(h.bond, 1)}
          </span>
        </div>
      ))}
    </div>
  );
}

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
