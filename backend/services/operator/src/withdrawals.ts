import type { QledgerWithdrawal, RestClient } from "@qorechain/rdk";
import type { UnifiedAccount } from "@qorechain/sdk";
import type { Logger } from "@lazarus/core/log";

export class WithdrawalExecutor {
  constructor(_rest: RestClient, _me: UnifiedAccount, _rollupId: string, _log: Logger) {}
  async tick(_finalized: { index: number; withdrawals: QledgerWithdrawal[] }[]): Promise<void> {}
}
