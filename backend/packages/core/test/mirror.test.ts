import { describe, expect, it } from "vitest";
import { QledgerLedger, encodeQledgerDeposit, executeQledger } from "@qorechain/rdk";
import { L2Key } from "../src/wallet.js";
import { bytes } from "../src/bytes.js";

describe("qledger replay (offline)", () => {
  it("a deposit then a transfer moves balances and bumps the nonce; a bad nonce is a no-op", () => {
    const a = new L2Key(new Uint8Array(32).fill(1));
    const b = new L2Key(new Uint8Array(32).fill(2));
    const env = { chainId: "qorechain-diana", rollupId: "lazarus-1" };
    const led = new QledgerLedger();
    const dep = encodeQledgerDeposit(bytes(a.accountId), 5_000_000n); // "QLDP" | account[32] | be64(amount)
    executeQledger(env, led, [{ height: 1, poster: "deposit:qor1test", payload: dep }]);
    expect(led.get(bytes(a.accountId)).balance).toBe(5_000_000n);
    executeQledger(env, led, [{ height: 2, poster: "qor1poster", payload: a.transfer(0n, b.accountId, 1_500_000n) }]);
    expect(led.get(bytes(a.accountId))).toEqual({ balance: 3_500_000n, nonce: 1n });
    expect(led.get(bytes(b.accountId)).balance).toBe(1_500_000n);
    executeQledger(env, led, [{ height: 3, poster: "qor1poster", payload: a.transfer(0n, b.accountId, 1n) }]); // stale nonce
    expect(led.get(bytes(a.accountId)).balance).toBe(3_500_000n);
  });
});
