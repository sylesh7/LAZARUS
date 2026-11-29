import type {
  ActionKind, AgentDetail, Approval, BatchRow, Catalog, Config, EvidenceLine, MemoryResponse, Metrics,
  ReceiptResponse, ReceiptVerification, Report, SettlementReceipt, TimelineItem, VoiceReply,
} from "./types";
import type { PublicKeyCredentialCreationOptionsJSON, RegistrationResponseJSON, AuthenticationResponseJSON } from "@simplewebauthn/browser";
import { MOCK } from "@/mock"; // MOCK: remove with the mock/ folder

export const API = (process.env.NEXT_PUBLIC_LZ_API ?? "http://localhost:7300").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal }): Promise<T> {
  if (MOCK) return (await import("@/mock/server")).mockCall<T>(path, init); // MOCK: remove with the mock/ folder
  let r: Response;
  try {
    r = await fetch(API + path, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: init?.signal,
    });
  } catch {
    throw new ApiError(0, "API unreachable. Is `pnpm api` running?");
  }
  const text = await r.text();
  let body: any = undefined;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    /* non-JSON body */
  }
  if (!r.ok) throw new ApiError(r.status, body?.error ?? body?.message ?? `HTTP ${r.status}`);
  return body as T;
}

export const api = {
  // reads
  config: () => call<Config>("/v1/config"),
  agents: () => call<AgentDetail[]>("/v1/agents"),
  agent: (id: string) => call<AgentDetail>(`/v1/agents/${id}`),
  memory: (id: string) => call<MemoryResponse>(`/v1/agents/${id}/memory`),
  timeline: (id: string, limit = 100) => call<TimelineItem[]>(`/v1/agents/${id}/timeline?limit=${limit}`),
  batches: () => call<BatchRow[]>("/v1/batches"),
  receipt: (i: number) => call<ReceiptResponse>(`/v1/receipts/${i}`),
  verifyReceipt: (receipt: SettlementReceipt) => call<ReceiptVerification>("/v1/receipts/verify", { method: "POST", body: { receipt } }),
  metrics: () => call<Metrics>("/v1/metrics"),
  evidence: () => call<EvidenceLine[]>("/v1/evidence"),
  catalog: () => call<Catalog>("/v1/catalog"),
  report: (hash: string) => call<Report>(`/v1/reports/${hash}`),

  // owner
  registerOptions: (name: string) =>
    call<{ ticket: string; options: PublicKeyCredentialCreationOptionsJSON }>("/v1/owner/register/options", { method: "POST", body: { name } }),
  registerVerify: (body: { ticket: string; response: RegistrationResponseJSON; ownerPubkey: string; popSig: string }) =>
    call<{ ownerId: string; ownerKeyHash: `0x${string}` }>("/v1/owner/register/verify", { method: "POST", body }),

  // approvals
  prepareAction: (body: { ownerId: string; agentId: string; kind: ActionKind; args?: Record<string, string | string[]> }) =>
    call<Approval>("/v1/actions/prepare", { method: "POST", body }),
  prepareAgent: (body: { ownerId: string; name: string; profile: "demo" | "steady"; title: string; pages: number[]; depositQor: number }) =>
    call<Approval>("/v1/agents/prepare", { method: "POST", body }),
  submitApproval: (body: { approvalId: string; webauthn: AuthenticationResponseJSON; ownerSig: string }) =>
    call<{ ok: true; result: Record<string, unknown> }>("/v1/approvals/submit", { method: "POST", body }),

  // demo + voice
  kill: (agentId: string) => call<{ killed: string; at: string }>("/v1/demo/kill", { method: "POST", body: { agentId } }),
  voice: (text: string, agentId?: string) => call<VoiceReply>("/v1/voice/intent", { method: "POST", body: { text, agentId } }),
};
