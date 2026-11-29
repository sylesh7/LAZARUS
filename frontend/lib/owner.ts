import { mldsa87 } from "@qorechain/pqc";
import { bytesToHex, hexToBytes, keccak256, toBytes, type Hex } from "viem";

/** Fixed PRF salt: the same passkey always yields the same owner key. */
export const PRF_SALT: Uint8Array = hexToBytes(keccak256(toBytes("lazarus/owner-key/v1")));

/** Must equal the backend's popDigest (services/api/src/owner.ts). */
export const popDigest = (credentialId: string): Hex => keccak256(toBytes(`lazarus/owner-pop/v1|${credentialId}`));

export interface OwnerKey {
  publicKey: Uint8Array; // 2,592 bytes
  secretKey: Uint8Array; // 4,896 bytes. Wipe after use
}

/** PRF output (≥32 bytes) → deterministic ML-DSA-87 key pair. */
export function ownerKeyFromPrf(prf: ArrayBuffer | Uint8Array): OwnerKey {
  const all = prf instanceof Uint8Array ? prf : new Uint8Array(prf);
  if (all.length < 32) throw new Error("PRF output too short");
  const seed = all.slice(0, 32);
  try {
    return mldsa87.keygen(seed);
  } finally {
    seed.fill(0);
  }
}

/** ML-DSA-87 over the 32 raw digest bytes (deterministic, same as the SDK's pqcSign). */
export function signDigest(secretKey: Uint8Array, digest: Hex): Hex {
  return bytesToHex(mldsa87.sign(secretKey, hexToBytes(digest)));
}

export const ownerKeyHash = (publicKey: Uint8Array): Hex => keccak256(publicKey);

export function wipe(k: OwnerKey) {
  k.secretKey.fill(0);
}
