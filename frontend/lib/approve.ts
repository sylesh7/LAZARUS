import type { Approval } from "./types";
import { assertWithPrf, PasskeyError } from "./passkey";
import { ownerKeyFromPrf, ownerKeyHash, signDigest, wipe } from "./owner";

/** Touch ID → derive owner key → check it is the registered one → sign the digest → wipe. */
export async function signApproval(approval: Approval, expectedKeyHash: string) {
  const { response, prf } = await assertWithPrf(approval.webauthn);
  const key = ownerKeyFromPrf(prf);
  try {
    if (ownerKeyHash(key.publicKey).toLowerCase() !== expectedKeyHash.toLowerCase())
      throw new PasskeyError("wrong-passkey", "That passkey does not hold this owner's key. Use the passkey created on /owner.");
    return { webauthn: response, ownerSig: signDigest(key.secretKey, approval.digest) };
  } finally {
    wipe(key);
    new Uint8Array(prf).fill(0);
  }
}
