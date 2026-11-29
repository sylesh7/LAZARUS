// ---- copied from services/api/src/types.ts ----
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
  | "heartbeat" | "checkpoint" | "lease-expired" | "takeover-requested" | "approval" | "resurrected"
  | "suspicious" | "surgery" | "owner-action" | "batch" | "slash" | "withdrawal" | "genesis" | "incident";

export interface LzEvent {
  id: string;
  t: string;
  type: LzEventType;
  agentId?: string;
  say: string;
  data: Record<string, unknown>;
}

export interface VoiceReply {
  say: string;
  intent: "status" | "explain" | "rewind" | "forget" | "withdraw" | "pause" | "resume" | "create_agent" | "kill_host" | "unknown";
  proposal?: { kind: string; agentId?: string; args?: Record<string, unknown> };
}
// ---- end of copy ----

export const EVENT_TYPES: LzEventType[] = [
  "heartbeat", "checkpoint", "lease-expired", "takeover-requested", "approval", "resurrected",
  "suspicious", "surgery", "owner-action", "batch", "slash", "withdrawal", "genesis", "incident",
];

export interface Config {
  chainId: string;
  evmChainId: number;
  rollupId: string;
  control: `0x${string}`;
  explorer: string;
  hosts: { role: string; evm: string; qor: string; url: string }[];
}

export type BatchStatus = "submitted" | "challenged" | "finalized" | "rejected";
export interface BatchRow {
  index: number;
  status: BatchStatus | string;
  txCount: number;
  inboxStart: number;
  inboxEnd: number;
  stateRoot: string;
  withdrawalsRoot: string;
  submittedAt: number;
  finalizedAt: number;
}

/** @qorechain/rdk SettlementReceipt (fields the UI shows; the rest pass through untouched). */
export interface SettlementReceipt {
  version: number;
  chainId?: string;
  rollupId: string;
  layerId: string;
  batchIndex: number;
  creator: string;
  algorithm: string;
  stateRoot: string;
  layerHeight: number;
  mainChainHeight: number;
  anchoredAt: number;
  pqcSignature: string;
  batchStateRoot: string;
  [k: string]: unknown;
}
export interface ReceiptVerification {
  valid: boolean;
  mode: "chain" | "signature-only";
  checks: {
    rollupLayerBinding: boolean;
    batchStateRoot: boolean;
    anchorOnChain: boolean;
    creatorAuthority: boolean;
    pqcSignature: boolean;
    chainBinding: boolean;
  };
  reason?: string;
  [k: string]: unknown;
}
export interface ReceiptResponse {
  receipt: SettlementReceipt;
  verification: ReceiptVerification;
}

export interface MemoryResponse {
  checkpointId?: string;
  epoch?: string;
  memEpoch?: string;
  step?: number;
  done?: boolean;
  skip?: number[];
  nodes: MemoryNodeView[];
  error?: string;
}

export interface Metrics {
  resurrections: Record<string, unknown>[];
  timing: { t: string; agentId: string; tTakeoverSec: number; tResumeSec: number }[];
  liveResurrectionGate: Record<string, unknown> | null;
}

export interface EvidenceLine {
  t: string;
  kind: string;
  txHash: string;
  url: string;
  [k: string]: unknown;
}

export interface Catalog {
  provider: string;
  priceUqor: string;
  pages: { id: number; title: string }[];
}

export interface Report {
  agentId: string;
  epoch: string;
  kind: string;
  facts: Record<string, unknown>;
  text: string;
  model: string;
  at: string;
}

/** What /v1/actions/prepare and /v1/agents/prepare return. `webauthn` goes to startAuthentication. */
export interface Approval {
  approvalId: string;
  digest: `0x${string}`;
  webauthn: import("@simplewebauthn/browser").PublicKeyCredentialRequestOptionsJSON;
  describe: Record<string, unknown>;
}

export type ActionKind = "rewind" | "forget" | "withdraw" | "pause" | "resume" | "retire";
