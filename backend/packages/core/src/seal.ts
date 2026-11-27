import { deriveSealKeys, open, seal, sealEpochKey, openEpochKey, sealBatch, openBatch, type SealKeyPair, type EpochKey } from "@qorechain/qoreseal";
import type { Hex } from "viem";
import { NET, mnemonicOf, type Role } from "./env.js";
import { makeRest } from "./rest.js";
import { bytes, hex } from "./bytes.js";
import { evmToQor } from "@qorechain/sdk";

/** A role's QoreSeal keys (ML-KEM-1024 + X25519), derived from its mnemonic, index 0. */
export function sealKeysOf(role: Role): SealKeyPair {
  return deriveSealKeys({ mnemonic: mnemonicOf(role), index: 0 });
}

/** The ML-KEM-1024 key an address published in the chain's KEM registry. */
export async function kemKeyOf(evmOrQor: string): Promise<Uint8Array> {
  const addr = evmOrQor.startsWith("0x") ? evmToQor(evmOrQor) : evmOrQor;
  const k = await makeRest().getKemKey(addr);
  if (!k) throw new Error(`${addr} has no ML-KEM key in the KEM registry`);
  return bytes(k.publicKey);
}

const shardPurpose = (agentId: Hex, epoch: bigint, index: number, phase: "deal" | "release") =>
  `lazarus/shard/${phase}/${agentId}/${epoch}/${index}`;

/** Seal one Shamir share to one recipient (ML-KEM-1024 only: the recipient key is read from chain). */
export function sealShare(args: { agentId: Hex; epoch: bigint; index: number; phase: "deal" | "release"; share: Uint8Array; recipientKem: Uint8Array }): Uint8Array {
  return seal({
    chainId: NET.chainId,
    purpose: shardPurpose(args.agentId, args.epoch, args.index, args.phase),
    recipients: [{ mlkemPublicKey: args.recipientKem }],
    plaintext: args.share,
    mode: "mlkem",
  });
}

export function openShare(args: { agentId: Hex; epoch: bigint; index: number; phase: "deal" | "release"; envelope: Uint8Array; keys: SealKeyPair }): Uint8Array {
  return open({
    chainId: NET.chainId,
    purpose: shardPurpose(args.agentId, args.epoch, args.index, args.phase),
    envelope: args.envelope,
    keys: args.keys,
  });
}

const memKeyPurpose = (agentId: Hex) => `lazarus/memkey/${agentId}`;

/** Seal a memory epoch key to ≤ 3 ML-KEM recipients (one MEMKEY post stays < 6 KiB). */
export function sealMemKey(agentId: Hex, epochKey: EpochKey, recipientKems: Uint8Array[]): Uint8Array {
  if (recipientKems.length > 3) throw new Error("≤ 3 recipients per MEMKEY post");
  return sealEpochKey({
    chainId: NET.chainId,
    purpose: memKeyPurpose(agentId),
    epochKey,
    recipients: recipientKems.map((k) => ({ mlkemPublicKey: k })),
    mode: "mlkem",
  });
}

export function openMemKey(agentId: Hex, envelope: Uint8Array, keys: SealKeyPair): EpochKey {
  return openEpochKey({ chainId: NET.chainId, purpose: memKeyPurpose(agentId), envelope, keys });
}

/** Encrypt a memory snapshot under a memory epoch key. */
export function sealSnapshot(agentId: Hex, epochKey: EpochKey, seq: bigint, data: Uint8Array) {
  return sealBatch({ epochKey, context: `lazarus/mem/${agentId}`, batchIndex: seq, data });
}

export function openSnapshot(blob: Uint8Array, keys: EpochKey[]) {
  return openBatch({ blob, keys });
}

export const kemHex = (k: Uint8Array) => hex(k);
