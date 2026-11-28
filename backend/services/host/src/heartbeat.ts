import { join } from "node:path";
import type { Address, Hex } from "viem";
import type { UnifiedAccount } from "@qorechain/sdk";
import { readJson, stateDir, writeJson } from "@lazarus/core/env";
import { dHb, encodePost } from "@lazarus/core/codec";
import { domain } from "@lazarus/core/control";
import { signDigest } from "@lazarus/core/pq";
import { postBytes } from "@lazarus/core/wallet";
import type { Logger } from "@lazarus/core/log";

interface HbState {
  epoch: bigint;
  seq: bigint;
  lastPostedLeaseUntil: bigint;
  lastPostAt: number;
}

export class Heartbeater {
  private readonly file: string;
  private st: HbState;

  constructor(private readonly me: UnifiedAccount, private readonly role: string, private readonly agentId: Hex, private readonly log: Logger) {
    this.file = join(stateDir(`host-${role}`), `hb-${agentId}.json`);
    this.st = readJson<HbState>(this.file, { epoch: 0n, seq: 0n, lastPostedLeaseUntil: 0n, lastPostAt: 0 });
  }

  get lastPostedLeaseUntil(): bigint {
    return this.st.lastPostedLeaseUntil;
  }

  /** Post a heartbeat if the interval elapsed. `seq` never repeats within an epoch (persisted). */
  async maybeBeat(args: { epoch: bigint; tip: bigint; leaseBlocks: bigint; checkpoint: Hex; intervalMs: number; minSeq: bigint }): Promise<void> {
    if (Date.now() - this.st.lastPostAt < args.intervalMs) return;
    if (this.st.epoch !== args.epoch) this.st = { epoch: args.epoch, seq: 0n, lastPostedLeaseUntil: 0n, lastPostAt: 0 };
    const seq = (this.st.seq > args.minSeq ? this.st.seq : args.minSeq) + 1n;
    // inclusion is ≥ tip, so tip + L never exceeds inclusion + L (rule 1)
    const leaseUntil = args.tip + args.leaseBlocks;
    const body = { agentId: this.agentId, epoch: args.epoch, seq, host: this.me.evm.toLowerCase() as Address, leaseUntil, checkpoint: args.checkpoint };
    const sig = signDigest(this.me.pqc.secretKey, dHb(domain(), body));
    this.st = { ...this.st, seq, lastPostAt: Date.now() };
    writeJson(this.file, this.st); // persist seq BEFORE posting: a crash can skip a seq, never reuse one
    const r = await postBytes(this.me, encodePost("HEARTBEAT", { ...body, sig }));
    this.st.lastPostedLeaseUntil = leaseUntil;
    writeJson(this.file, this.st);
    this.log("heartbeat", { agentId: this.agentId, epoch: args.epoch, seq, leaseUntil, tx: r.transactionHash, gasUsed: r.gasUsed });
  }
}
