import { pqcSign, pqcVerify, evmToQor } from "@qorechain/sdk";
import type { Hex } from "viem";
import { bytes, hex } from "./bytes.js";
import { onChainPqcKey } from "./native.js";

/** ML-DSA-87 signature (4,627 bytes) over the 32 raw bytes of a digest. Deterministic. */
export function signDigest(secretKey: Uint8Array, digest: Hex): Hex {
  const sig = pqcSign(secretKey, bytes(digest));
  if (sig.length !== 4627) throw new Error(`unexpected ML-DSA-87 signature length ${sig.length}`);
  return hex(sig);
}

export function verifyDigest(publicKey: Uint8Array, digest: Hex, sig: Hex | Uint8Array): boolean {
  return pqcVerify(publicKey, bytes(digest), bytes(sig));
}

/** Cache of host ML-DSA-87 keys read from chain (they only change on rotation). */
const keyCache = new Map<string, { pubkey: Uint8Array; at: number }>();
export async function chainKeyOf(evmAddress: string, maxAgeMs = 10 * 60_000): Promise<Uint8Array> {
  const k = evmAddress.toLowerCase();
  const hit = keyCache.get(k);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.pubkey;
  const st = await onChainPqcKey(evmToQor(k));
  if (!st.registered || !st.pubkey || !st.proven) throw new Error(`${k} has no proven ML-DSA-87 key on chain`);
  keyCache.set(k, { pubkey: st.pubkey, at: Date.now() });
  return st.pubkey;
}

/** Verify a digest signature against the signer's on-chain key (what LazarusControl does). */
export async function verifyByChainKey(evmAddress: string, digest: Hex, sig: Hex | Uint8Array): Promise<boolean> {
  return verifyDigest(await chainKeyOf(evmAddress), digest, sig);
}
