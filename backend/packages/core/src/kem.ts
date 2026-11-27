import type { UnifiedAccount } from "@qorechain/sdk";
import { sendNative } from "./native.js";
import { makeRest } from "./rest.js";
import { eqHex } from "./bytes.js";

/** Publish (or confirm) the account's ML-KEM-1024 key in the chain's KEM registry. */
export async function ensureKemRegistered(acc: UnifiedAccount, mlkemPublicKey: Uint8Array): Promise<string | undefined> {
  const cur = await makeRest().getKemKey(acc.cosmos);
  if (cur && eqHex(cur.publicKey, mlkemPublicKey)) return undefined;
  // SDK default registry encodes MsgRegisterKEMKey from an object (used live by other Fest teams).
  const r = await sendNative(
    acc,
    [{ typeUrl: "/qorechain.pqc.v1.MsgRegisterKEMKey", value: { sender: acc.cosmos, algorithmId: 2, publicKey: mlkemPublicKey } }],
    { kind: "kem" },
  );
  return r.transactionHash;
}
