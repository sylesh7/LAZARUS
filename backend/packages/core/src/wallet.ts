import { depositToRollupMsg, encodeQledgerTx, postRollupDataMsg, qledgerKeypairFromSeed, signQledgerTx } from "@qorechain/rdk";
import type { UnifiedAccount } from "@qorechain/sdk";
import { createHash } from "node:crypto";
import { NET, ROLLUP_ID, mnemonicOf, type Role } from "./env.js";
import { sendNative, type Msg, type SendResult } from "./native.js";
import { bytes, hex, wipe } from "./bytes.js";

/** Post raw bytes to the rollup inbox from a role account. */
export function postBytes(acc: UnifiedAccount, data: Uint8Array, rollupId = ROLLUP_ID): Promise<SendResult> {
  if (data.length > 6144) throw new Error(`post of ${data.length} bytes exceeds the 6 KiB qledger limit`);
  return sendNative(acc, [postRollupDataMsg({ poster: acc.cosmos, rollupId, data }) as Msg], { kind: "post" });
}

/** L1 → L2: credit a 32-byte qledger account (≥ 1 QOR). */
export function deposit(acc: UnifiedAccount, accountIdHex: string, amountUqor: bigint, rollupId = ROLLUP_ID): Promise<SendResult> {
  if (amountUqor < 1_000_000n) throw new Error("deposits are at least 1 QOR");
  return sendNative(acc, [depositToRollupMsg({ depositor: acc.cosmos, rollupId, account: bytes(accountIdHex), amount: amountUqor.toString() }) as Msg], { kind: "deposit" });
}

/** An L2 ML-DSA-44 key pair held in memory (the agent wallet or the provider). */
export class L2Key {
  readonly publicKey: Uint8Array;
  private readonly secretKey: Uint8Array;
  readonly accountId: `0x${string}`;

  constructor(seed: Uint8Array) {
    const kp = qledgerKeypairFromSeed(seed);
    this.publicKey = kp.publicKey;
    this.secretKey = kp.secretKey;
    this.accountId = hex(kp.accountId);
  }

  transfer(nonce: bigint, toAccountId: string, amountUqor: bigint, rollupId = ROLLUP_ID): Uint8Array {
    return encodeQledgerTx(
      signQledgerTx({ chainId: NET.chainId, rollupId, secretKey: this.secretKey, publicKey: this.publicKey, nonce, amount: amountUqor, to: bytes(toAccountId) }),
    );
  }

  withdraw(nonce: bigint, recipientQor: string, amountUqor: bigint, rollupId = ROLLUP_ID): Uint8Array {
    return encodeQledgerTx(
      signQledgerTx({ chainId: NET.chainId, rollupId, secretKey: this.secretKey, publicKey: this.publicKey, nonce, amount: amountUqor, recipient: recipientQor }),
    );
  }

  destroy(): void {
    wipe(this.secretKey);
  }
}

/** PROVIDER's deterministic L2 key (no extra secret stored). */
export function providerL2(): L2Key {
  const seed = createHash("sha256").update(`lazarus/provider-l2/v1|${mnemonicOf("PROVIDER" as Role)}`).digest();
  return new L2Key(new Uint8Array(seed));
}
