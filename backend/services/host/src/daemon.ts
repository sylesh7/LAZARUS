import type { UnifiedAccount } from "@qorechain/sdk";
import type { Hex } from "viem";
import type { HostRole } from "@lazarus/core/env";
import type { Peers } from "@lazarus/core/peers";
import type { InboxFeed } from "@lazarus/core/feed";
import type { Mirror } from "@lazarus/core/mirror";
import type { Logger } from "@lazarus/core/log";
import type { SealKeyPair } from "@qorechain/qoreseal";
import type { LLM } from "@lazarus/core/llm";
import type { BlobStore } from "./blobs.js";
import { listAgents } from "@lazarus/core/genesis";
import { Supervisor } from "./supervisor.js";

export interface DaemonDeps {
  role: HostRole;
  me: UnifiedAccount;
  peers: Peers;
  token: string;
  blobs: BlobStore;
  feed: InboxFeed;
  mirror: Mirror;
  log: Logger;
  sealKeys: SealKeyPair;
  llm: LLM;
  contentUrl: string;
}

export class Daemon {
  readonly agents = new Set<Hex>();
  readonly skipped = new Set<Hex>();
  readonly sups = new Map<Hex, Supervisor>();
  private lastTip = 0n;

  constructor(readonly d: DaemonDeps) {}

  /**
   * Agents whose GENESIS post lists this host.
   *
   * `LZ_SKIP_AGENTS` (comma-separated agent ids or names) retires an agent
   * locally: the host simply never supervises it, so it costs no gas. It is
   * the cheap counterpart of an owner PAUSE — PAUSE is the on-chain, auditable
   * way and is what the owner API uses; this one is for the operator's own
   * running costs and leaves no trace on chain.
   */
  discover(): void {
    const mine = this.d.me.evm.toLowerCase();
    // GENESIS carries no name, so names are resolved through the local record.
    const want = (process.env.LZ_SKIP_AGENTS ?? "")
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    const skip = new Set(want);
    if (want.length) for (const a of listAgents()) if (want.includes(a.name.toLowerCase())) skip.add(a.agentId.toLowerCase());
    for (const e of this.d.feed.entries) {
      if (e.post?.kind !== "GENESIS") continue;
      const hosts = (e.post.body.hosts as string[]).map((h) => h.toLowerCase());
      if (skip.has(String(e.post.body.agentId).toLowerCase())) {
        if (!this.skipped.has(e.post.body.agentId)) {
          this.skipped.add(e.post.body.agentId);
          this.d.log("agent-skipped", { agentId: e.post.body.agentId });
        }
        continue;
      }
      if (hosts.includes(mine) && !this.agents.has(e.post.body.agentId)) {
        this.agents.add(e.post.body.agentId);
        this.d.log("agent-discovered", { agentId: e.post.body.agentId });
      }
    }
  }

  async tick(tip: bigint): Promise<void> {
    this.lastTip = tip;
    this.discover();
    for (const id of this.agents) {
      let s = this.sups.get(id);
      if (!s) {
        s = new Supervisor(id, { ...this.d, onSuspicious: (agentId, nodeId) => this.d.log("suspicious-source", { agentId, nodeId }) });
        this.sups.set(id, s);
      }
      await s.tick(tip).catch((e) => this.d.log("supervisor-error", { agentId: id, error: String(e?.message ?? e) }));
    }
  }

  status() {
    return {
      role: this.d.role,
      evm: this.d.me.evm,
      tip: this.lastTip.toString(),
      inboxHead: this.d.feed.head.toString(),
      agents: [...this.agents],
      supervisors: [...this.sups.values()].map((s) => ({
        agentId: s.agentId,
        state: s.state,
        epoch: s.last?.view.epoch.toString(),
        holder: s.last?.view.holder,
        leaseUntil: s.last?.lease.leaseUntil.toString(),
        dead: s.last?.lease.dead,
        paused: s.last?.lease.paused,
      })),
    };
  }
}
