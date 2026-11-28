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
  readonly sups = new Map<Hex, Supervisor>();
  private lastTip = 0n;

  constructor(readonly d: DaemonDeps) {}

  /** Agents whose GENESIS post lists this host. */
  discover(): void {
    const mine = this.d.me.evm.toLowerCase();
    for (const e of this.d.feed.entries) {
      if (e.post?.kind !== "GENESIS") continue;
      const hosts = (e.post.body.hosts as string[]).map((h) => h.toLowerCase());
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
