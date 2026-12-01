/** The frontend copies this file verbatim. Keep it dependency-free. */
export type HostState = "HOLDER" | "BACKUP" | "FENCED" | "CANDIDATE" | "DOWN";

export interface AgentSummary {
  agentId: `0x${string}`;
  name: string;
  profile: "demo" | "steady";
  epoch: string;
  holderRole: string;
  alive: boolean;
  paused: boolean;
  leaseUntil: string;
  tip: string;
  walletBalance: string;
  step: number;
  done: boolean;
}

export interface AgentDetail extends AgentSummary {
  /**
   * The owner key hash the CONTRACT holds for this agent. The console compares
   * it with the hash of the key it has registered, so it can disable owner
   * controls for an agent that is not yours instead of letting the click fail:
   * `/v1/actions/prepare` rejects that case with 403 ("this owner does not own
   * that agent"), which is the right answer but a poor thing to learn from a
   * button. Served because the UI needs it, not because the chain volunteers it.
   */
  ownerKeyHash: `0x${string}`;
  hosts: { role: string; evm: string; state: HostState; bond: string; slashed: boolean; rank: number }[];
  wallet: `0x${string}`;
  threshold: number;
  leaseBlocks: string;
  graceBlocks: string;
  lastHeartbeat?: { seq: string; height: string; host: string };
  lastCheckpoint?: { id: string; seq: string; step: number; height: string };
  resurrections: { newEpoch: string; oldHost: string; newHost: string; takeoverTx: string; height: string }[];
  suspicious: { nodeId: string; preview: string }[];
}

export interface MemoryNodeView {
  id: string;
  kind: "source" | "summary" | "report" | "note";
  parents: string[];
  preview: string;
  flags: string[];
  mem?: string;
  step: number;
}

export interface TimelineItem {
  seq: string;
  height: string;
  kind: string;
  posterRole: string;
  summary: string;
  blockUrl: string;
}

export type LzEventType =
  | "heartbeat"
  | "checkpoint"
  | "lease-expired"
  | "takeover-requested"
  | "approval"
  | "resurrected"
  | "suspicious"
  | "surgery"
  | "owner-action"
  | "batch"
  | "slash"
  | "withdrawal"
  | "genesis"
  | "incident";

export interface LzEvent {
  id: string;
  t: string;
  type: LzEventType;
  agentId?: string;
  say: string; // one sentence for the voice narrator
  data: Record<string, unknown>;
}

export interface VoiceReply {
  say: string;
  intent:
    | "status"
    | "explain"
    | "rewind"
    | "forget"
    | "withdraw"
    | "pause"
    | "resume"
    | "create_agent"
    | "kill_host"
    | "unknown";
  /** The frontend turns this into /v1/actions/prepare + Touch ID. Voice never acts on its own. */
  proposal?: { kind: string; agentId?: string; args?: Record<string, unknown> };
}

/**
 * The paid page catalog, as `/v1/catalog` serves it (proxied from the content
 * service). `error` is set instead of a non-200 when the content service cannot
 * be reached, so the page picker can degrade without failing the console.
 */
export interface Catalog {
  provider: string;
  priceUqor: string;
  pages: { id: number; title: string }[];
  error?: string;
}
