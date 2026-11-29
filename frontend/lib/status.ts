import type { AgentDetail, AgentSummary, BatchRow, HostState } from "./types";
import type { Tone } from "@/components/ui";
import { blocksLeft } from "./format";

export type AgentStatus = "Alive" | "Lease expired" | "Paused";
export function agentStatus(a: AgentSummary): { label: AgentStatus; tone: Tone } {
  if (a.paused) return { label: "Paused", tone: "muted" };
  if (a.alive) return { label: "Alive", tone: "ok" };
  return { label: "Lease expired", tone: "warn" };
}

export function leaseText(a: AgentDetail): string {
  if (a.paused) return "No lease while paused";
  const left = blocksLeft(a.leaseUntil, a.tip);
  if (left >= 0) return `Lease ends in ${left} block${left === 1 ? "" : "s"}`;
  return `Lease expired ${-left} block${left === -1 ? "" : "s"} ago`;
}

export function hostTone(s: HostState, slashed: boolean): Tone {
  if (slashed) return "bad";
  return { HOLDER: "ok", BACKUP: "muted", CANDIDATE: "info", FENCED: "warn", DOWN: "bad" }[s] as Tone;
}

export function batchTone(s: BatchRow["status"]): Tone {
  return ({ finalized: "ok", submitted: "info", challenged: "warn", rejected: "bad" } as Record<string, Tone>)[s] ?? "muted";
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
