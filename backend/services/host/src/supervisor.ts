import { join } from "node:path";
import type { Address, Hex } from "viem";
import type { SealKeyPair } from "@qorechain/qoreseal";
import type { UnifiedAccount } from "@qorechain/sdk";
import { observe, isHolder, type AgentObservation } from "@lazarus/core/observe";
import { shouldFence } from "@lazarus/core/lease";
import type { InboxFeed } from "@lazarus/core/feed";
import type { Mirror } from "@lazarus/core/mirror";
import type { Peers } from "@lazarus/core/peers";
import type { LLM } from "@lazarus/core/llm";
import type { Logger } from "@lazarus/core/log";
import { stateDir } from "@lazarus/core/env";
import type { BlobStore } from "./blobs.js";
import { Heartbeater } from "./heartbeat.js";
import { HolderRunner } from "./holder.js";
import { Takeover } from "./takeover.js";

export type HostState = "BACKUP" | "HOLDER" | "FENCED" | "CANDIDATE" | "RETIRED";
const ZERO = ("0x" + "00".repeat(32)) as Hex;

export interface SupervisorDeps {
  me: UnifiedAccount;
  role: string;
  feed: InboxFeed;
  mirror: Mirror;
  blobs: BlobStore;
  peers: Peers;
  token: string;
  sealKeys: SealKeyPair;
  llm: LLM;
  contentUrl: string;
  log: Logger;
  onSuspicious: (agentId: Hex, nodeId: Hex) => void;
}

export class Supervisor {
  state: HostState = "BACKUP";
  last?: AgentObservation;
  readonly hb: Heartbeater;
  holder?: HolderRunner;
  private takeover?: Takeover;
  readonly opts = {
    fenceMargin: BigInt(process.env.LZ_FENCE_MARGIN ?? 3),
  };

  /**
   * Heartbeat interval, derived from THIS agent's own lease.
   *
   * D13: the doc exposes one global `LZ_HB_MS` and pairs 8 s with the `demo`
   * profile (lease 15 blocks ≈ 20 s) and 25 s with `steady` (lease 45 ≈ 60 s).
   * A single env var knows nothing about the agent it is beating for, so
   * `LZ_HB_MS=25000` against a demo agent beats slower than the lease expires
   * and the holder fences itself forever — observed live, HOLDER→FENCED one
   * tick after the first checkpoint. Derive it instead: ~1/2.4 of the lease, so
   * two beats fit inside every lease and one lost post is survivable. An
   * explicit LZ_HB_MS still wins, for deliberate experiments.
   */
  private intervalMs(leaseBlocks: bigint): number {
    const explicit = Number(process.env.LZ_HB_MS ?? 0);
    if (explicit > 0) return explicit;
    const BLOCK_MS = Number(process.env.LZ_BLOCK_MS ?? 1300); // Diana ≈ 1.3 s
    return Math.max(2_000, Math.round((Number(leaseBlocks) * BLOCK_MS) / 2.4));
  }

  constructor(readonly agentId: Hex, readonly d: SupervisorDeps) {
    this.hb = new Heartbeater(d.me, d.role, agentId, d.log);
  }

  async tick(tip: bigint): Promise<void> {
    const o = await observe(this.d.feed, this.agentId, tip);
    this.last = o;
    if (o.view.retired) {
      this.holder?.stop();
      return this.setState("RETIRED");
    }
    if (!isHolder(o, this.d.me.evm as Address)) {
      if (this.holder) {
        this.holder.stop();
        this.holder = undefined;
        this.d.log("demoted", { agentId: this.agentId, epoch: o.view.epoch });
      }
      this.setState("BACKUP");
      return this.backupTick(o, tip);
    }
    if (shouldFence(o.lease, tip, this.opts.fenceMargin, this.hb.lastPostedLeaseUntil)) {
      if (this.holder?.runtime) this.holder.runtime.running = false;
      return this.setState("FENCED");
    }
    this.setState("HOLDER");
    if (!o.lease.paused) {
      await this.hb.maybeBeat({
        epoch: o.view.epoch,
        tip,
        leaseBlocks: o.view.leaseBlocks,
        checkpoint: this.holder?.lastCheckpointId ?? o.lease.lastCheckpoint ?? ZERO,
        intervalMs: this.intervalMs(o.view.leaseBlocks),
        minSeq: o.lease.lastSeq,
      });
    }
    this.holder ??= new HolderRunner({ agentId: this.agentId, ...this.d });
    await this.holder.ensureStarted(o);
    await this.holder.applyOwnerActions(o);
    this.holder.kick(o.lease.paused);
  }

  /**
   * The backup side. The seed-file path handed to `Takeover` is the SAME one
   * `HolderRunner.seedFile()` reads, so once the takeover is recorded the new
   * holder finds the seed it sealed to itself before requesting.
   */
  protected async backupTick(o: AgentObservation, tip: bigint): Promise<void> {
    this.takeover ??= new Takeover(
      { agentId: this.agentId, me: this.d.me, role: this.d.role, feed: this.d.feed, mirror: this.d.mirror, sealKeys: this.d.sealKeys, log: this.d.log },
      (epoch) => join(stateDir(`host-${this.d.role}`), `seed-${this.agentId}-${epoch}.sealed`),
    );
    if (o.lease.dead && !o.lease.paused) this.setState("CANDIDATE");
    await this.takeover.tick(o, tip);
  }

  protected setState(s: HostState): void {
    if (s !== this.state) this.d.log("state", { agentId: this.agentId, from: this.state, to: s });
    this.state = s;
  }
}
