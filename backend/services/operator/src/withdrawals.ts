import { join } from "node:path";
import { executeWithdrawalMsg, qledgerWithdrawalProof, type QledgerWithdrawal, type RestClient } from "@qorechain/rdk";
import type { UnifiedAccount } from "@qorechain/sdk";
import { NET, readJson, stateDir, writeJson } from "@lazarus/core/env";
import { sendNative, type Msg } from "@lazarus/core/native";
import { evidence, type Logger } from "@lazarus/core/log";

export class WithdrawalExecutor {
  private readonly file: string;
  private paid: Record<string, string>;

  constructor(private readonly rest: RestClient, private readonly me: UnifiedAccount, private readonly rollupId: string, private readonly log: Logger) {
    this.file = join(stateDir("operator"), `paid-${rollupId}.json`);
    this.paid = readJson<Record<string, string>>(this.file, {});
  }

  async tick(finalized: { index: number; withdrawals: QledgerWithdrawal[] }[]): Promise<void> {
    for (const b of finalized) {
      for (let k = 0; k < b.withdrawals.length; k++) {
        const w = b.withdrawals[k];
        const key = `${b.index}:${w.index}`;
        if (this.paid[key]) continue;
        const proof = qledgerWithdrawalProof(NET.chainId, this.rollupId, b.withdrawals, k); // k = array position (F22)
        try {
          const r = await sendNative(
            this.me,
            [
              executeWithdrawalMsg({
                submitter: this.me.cosmos,
                rollupId: this.rollupId,
                batchIndex: b.index,
                withdrawalIndex: w.index.toString(), // global index (F22)
                recipient: w.recipient,
                denom: "uqor",
                amount: w.amount.toString(),
                proof,
              }) as Msg,
            ],
            { kind: "withdraw" },
          );
          this.paid[key] = r.transactionHash;
          evidence("withdrawal-executed", r.transactionHash, { batch: b.index, index: w.index.toString(), recipient: w.recipient, amount: w.amount.toString() });
          this.log("withdrawal-paid", { key, recipient: w.recipient, amount: w.amount, tx: r.transactionHash });
        } catch (e: any) {
          const m = String(e?.message ?? e);
          if (/already|executed|spent|processed/i.test(m)) {
            this.paid[key] = "already";
          } else {
            this.log("withdrawal-failed", { key, error: m });
            continue;
          }
        }
        writeJson(this.file, this.paid);
      }
    }
  }
}
