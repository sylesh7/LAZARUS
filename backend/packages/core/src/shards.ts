import { combine, split } from "shamir-secret-sharing";
import { qledgerKeypairFromSeed } from "@qorechain/rdk";
import { bytes, eqHex, hex, randomBytes, wipe } from "./bytes.js";

export const SHARES = 5;
export const THRESHOLD = 3;

/** A fresh 32-byte agent wallet seed and its qledger account id. */
export function newWalletSeed(): { seed: Uint8Array; accountId: `0x${string}` } {
  const seed = randomBytes(32);
  const kp = qledgerKeypairFromSeed(seed);
  wipe(kp.secretKey);
  return { seed, accountId: hex(kp.accountId) };
}

export function walletAccountId(seed: Uint8Array): `0x${string}` {
  const kp = qledgerKeypairFromSeed(seed);
  wipe(kp.secretKey);
  return hex(kp.accountId);
}

/** 5 shares, any 3 rebuild. Each share is 33 bytes (32 + x-coordinate). */
export async function splitSeed(seed: Uint8Array): Promise<Uint8Array[]> {
  if (seed.length !== 32) throw new Error("seed must be 32 bytes");
  const shares = await split(seed, SHARES, THRESHOLD);
  for (const s of shares) if (s.length !== 33) throw new Error(`unexpected share length ${s.length}`);
  return shares;
}

/**
 * Rebuild the seed and VERIFY it (the library does not): the rebuilt seed must
 * derive the wallet account id committed on chain. Wrong or corrupted shares throw.
 */
export async function rebuildSeed(shares: Uint8Array[], expectedAccountId: string): Promise<Uint8Array> {
  if (shares.length < THRESHOLD) throw new Error(`need ${THRESHOLD} shares, have ${shares.length}`);
  const seed = await combine(shares.slice(0, THRESHOLD));
  if (!eqHex(walletAccountId(seed), expectedAccountId)) {
    wipe(seed);
    throw new Error("rebuilt seed does not match the committed wallet: a share is wrong");
  }
  return seed;
}

export const shareIndex = (share: Uint8Array) => share[share.length - 1];
export { bytes as _bytes };
