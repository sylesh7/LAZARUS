import type { UnifiedAccount } from "@qorechain/sdk";
import type { Hex } from "viem";
import type { HostRole } from "@lazarus/core/env";
import type { Peers } from "@lazarus/core/peers";
import type { InboxFeed } from "@lazarus/core/feed";
import type { Mirror } from "@lazarus/core/mirror";
import type { Logger } from "@lazarus/core/log";
import type { BlobStore } from "./blobs.js";

export interface DaemonDeps {
  role: HostRole;
  me: UnifiedAccount;
  peers: Peers;
  token: string;
  blobs: BlobStore;
  feed: InboxFeed;
  mirror: Mirror;
  log: Logger;
}

export class Daemon {
  readonly agents = new Set<Hex>();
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
  }

  status() {
    return { role: this.d.role, evm: this.d.me.evm, tip: this.lastTip.toString(), inboxHead: this.d.feed.head.toString(), agents: [...this.agents] };
  }
}
