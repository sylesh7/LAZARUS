import { existsSync } from "node:fs";
import { join } from "node:path";
import { anchorSignBytesForBatch, planQledgerBatch, submitBatchMsg, type QledgerLedger, type RestClient } from "@qorechain/rdk";
import { pqcSign, type UnifiedAccount } from "@qorechain/sdk";
import { NET, stateDir } from "@lazarus/core/env";
import { sendNative, type Msg } from "@lazarus/core/native";
import { evidence, type Logger } from "@lazarus/core/log";

export const PAUSE_FILE = () => join(stateDir("operator"), "PAUSED");

export class Batcher {
  private lastSubmit = 0;
  constructor(
    private readonly rest: RestClient,
    private readonly me: UnifiedAccount,
    private readonly rollupId: string,
    private readonly log: Logger,
    private readonly minGapMs = Number(process.env.LZ_BATCH_GAP_MS ?? 30_000),
  ) {}

  /** One attempt: plan from `ledger` (state after the latest batch) and submit. */
  async tick(ledger: QledgerLedger): Promise<void> {
    if (existsSync(PAUSE_FILE())) return this.log("batcher-paused");
    if (Date.now() - this.lastSubmit < this.minGapMs) return;
    let plan;
    try {
      plan = await planQledgerBatch(this.rest, { chainId: NET.chainId, rollupId: this.rollupId, submitter: this.me.cosmos, ledger });
    } catch (e: any) {
      const m = String(e?.message ?? e);
      if (/nothing|no entries|consume|recent post|retained/i.test(m)) return; // nothing admissible now
      throw e;
    }
    const rollup = await this.rest.getRollup(this.rollupId);
    let anchorSignature: Uint8Array | undefined;
    if (rollup.creator === this.me.cosmos) {
      const signBytes = anchorSignBytesForBatch({
        chainId: NET.chainId,
        layerId: rollup.layerId || this.rollupId,
        batchIndex: plan.input.batchIndex,
        stateRoot: plan.input.stateRoot,
        txCount: plan.input.txCount,
      });
      anchorSignature = pqcSign(this.me.pqc.secretKey, signBytes);
    }
    const msg = submitBatchMsg({ ...plan.input, sequencer: this.me.cosmos, ...(anchorSignature ? { anchorSignature } : {}) }) as Msg;
    const r = await sendNative(this.me, [msg], { kind: "submitBatch" });
    this.lastSubmit = Date.now();
    evidence("batch-submit", r.transactionHash, {
      rollupId: this.rollupId,
      batchIndex: plan.input.batchIndex.toString(),
      inboxEnd: plan.input.inboxEnd.toString(),
      withdrawals: plan.result.withdrawals.length,
      anchored: Boolean(anchorSignature),
    });
    this.log("batch-submitted", { index: plan.input.batchIndex, inboxEnd: plan.input.inboxEnd, tx: r.transactionHash, gasUsed: r.gasUsed });
  }
}
