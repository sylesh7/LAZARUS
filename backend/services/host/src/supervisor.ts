import type { Address, Hex } from "viem";
import type { UnifiedAccount } from "@qorechain/sdk";
import { observe, isHolder, type AgentObservation } from "@lazarus/core/observe";
import { shouldFence } from "@lazarus/core/lease";
import type { InboxFeed } from "@lazarus/core/feed";
import type { Logger } from "@lazarus/core/log";
import { Heartbeater } from "./heartbeat.js";

export type HostState = "BACKUP" | "HOLDER" | "FENCED" | "CANDIDATE" | "RETIRED";

const ZERO = ("0x" + "00".repeat(32)) as Hex;

export class Supervisor {
  state: HostState = "BACKUP";
  last?: AgentObservation;
  readonly hb: Heartbeater;

  constructor(
    readonly agentId: Hex,
    readonly me: UnifiedAccount,
    readonly role: string,
    readonly feed: InboxFeed,
    readonly log: Logger,
    readonly opts = {
      hbIntervalMs: Number(process.env.LZ_HB_MS ?? 8_000),
      fenceMargin: BigInt(process.env.LZ_FENCE_MARGIN ?? 3),
    },
  ) {
    this.hb = new Heartbeater(me, role, agentId, log);
  }

  async tick(tip: bigint): Promise<void> {
    const o = await observe(this.feed, this.agentId, tip);
    this.last = o;
    if (o.view.retired) return this.setState("RETIRED");
    if (!isHolder(o, this.me.evm as Address)) {
      if (this.state === "HOLDER" || this.state === "FENCED") this.log("demoted", { agentId: this.agentId, epoch: o.view.epoch });
      return this.setState("BACKUP");
    }
    if (shouldFence(o.lease, tip, this.opts.fenceMargin, this.hb.lastPostedLeaseUntil)) return this.setState("FENCED");
    this.setState("HOLDER");
    if (!o.lease.paused) {
      await this.hb.maybeBeat({
        epoch: o.view.epoch,
        tip,
        leaseBlocks: o.view.leaseBlocks,
        checkpoint: o.lease.lastCheckpoint ?? ZERO,
        intervalMs: this.opts.hbIntervalMs,
        minSeq: o.lease.lastSeq,
      });
    }
  }

  private setState(s: HostState): void {
    if (s !== this.state) this.log("state", { agentId: this.agentId, from: this.state, to: s });
    this.state = s;
  }
}
