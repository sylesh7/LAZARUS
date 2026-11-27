import { decodeAbiParameters, encodeAbiParameters, keccak256, toBytes, type Address, type Hex } from "viem";
import { bytes, concatBytes, hex } from "./bytes.js";

export const MAGIC = new Uint8Array([0x4c, 0x5a, 0x52, 0x31]); // "LZR1"
export const MAX_POST = 6144;

export const KIND = {
  GENESIS: 0x00,
  HEARTBEAT: 0x01,
  TAKEOVER_REQUEST: 0x02,
  APPROVAL: 0x03,
  SHARD_DEAL: 0x04,
  SHARD_RELEASE: 0x05,
  RESURRECTION: 0x06,
  CHECKPOINT: 0x07,
  MEMKEY: 0x08,
  OWNER_ACTION: 0x09,
  SURGERY: 0x0a,
  INCIDENT: 0x0b,
} as const;
export type KindName = keyof typeof KIND;

export const ACTION = { REWIND: 1, FORGET: 2, WITHDRAW: 3, PAUSE: 4, RESUME: 5 } as const;

const P = {
  b32: { type: "bytes32" },
  addr: { type: "address" },
  u8: { type: "uint8" },
  u32: { type: "uint32" },
  u64: { type: "uint64" },
  u256: { type: "uint256" },
  bytes: { type: "bytes" },
  str: { type: "string" },
  addrs: { type: "address[]" },
  b32s: { type: "bytes32[]" },
} as const;

/** ABI layout of each kind's body (ICD §6.2). Order matters. */
export const LAYOUT = {
  GENESIS: [["agentId", P.b32], ["control", P.addr], ["registerTx", P.b32], ["wallet", P.b32], ["hosts", P.addrs], ["threshold", P.u8], ["leaseBlocks", P.u64], ["graceBlocks", P.u64], ["task", P.str]],
  HEARTBEAT: [["agentId", P.b32], ["epoch", P.u64], ["seq", P.u64], ["host", P.addr], ["leaseUntil", P.u64], ["checkpoint", P.b32], ["sig", P.bytes]],
  TAKEOVER_REQUEST: [["agentId", P.b32], ["newEpoch", P.u64], ["candidate", P.addr], ["deadLeaseUntil", P.u64], ["checkpoint", P.b32], ["newWallet", P.b32]],
  APPROVAL: [["agentId", P.b32], ["newEpoch", P.u64], ["candidate", P.addr], ["checkpoint", P.b32], ["newWallet", P.b32], ["approver", P.addr], ["sig", P.bytes]],
  SHARD_DEAL: [["agentId", P.b32], ["dealEpoch", P.u64], ["to", P.addr], ["index", P.u8], ["envelope", P.bytes]],
  SHARD_RELEASE: [["agentId", P.b32], ["newEpoch", P.u64], ["dealEpoch", P.u64], ["from", P.addr], ["to", P.addr], ["index", P.u8], ["envelope", P.bytes]],
  RESURRECTION: [["agentId", P.b32], ["oldEpoch", P.u64], ["newEpoch", P.u64], ["oldHost", P.addr], ["newHost", P.addr], ["fromCheckpoint", P.b32], ["oldWallet", P.b32], ["newWallet", P.b32], ["takeoverTx", P.b32], ["sig", P.bytes]],
  CHECKPOINT: [["agentId", P.b32], ["epoch", P.u64], ["seq", P.u64], ["prev", P.b32], ["blobCommit", P.b32], ["graphRoot", P.b32], ["memEpoch", P.u64], ["taskStep", P.u32], ["nodeCount", P.u32]],
  MEMKEY: [["agentId", P.b32], ["memEpoch", P.u64], ["envelope", P.bytes]],
  OWNER_ACTION: [["agentId", P.b32], ["action", P.u8], ["nonce", P.u64], ["params", P.bytes], ["ownerSig", P.bytes]],
  SURGERY: [["agentId", P.b32], ["epoch", P.u64], ["actionDigest", P.b32], ["fromCheckpoint", P.b32], ["newCheckpoint", P.b32], ["removed", P.b32s]],
  INCIDENT: [["agentId", P.b32], ["epoch", P.u64], ["reportHash", P.b32], ["uri", P.str]],
} as const satisfies Record<KindName, readonly (readonly [string, { type: string }])[]>;

export type Body = Record<string, any>;
export interface Post {
  kind: KindName;
  body: Body;
}

export class PostTooLarge extends Error {}

export function encodePost(kind: KindName, body: Body): Uint8Array {
  const layout = LAYOUT[kind];
  const values = layout.map(([name, t]) => {
    const v = body[name];
    if (v === undefined) throw new Error(`${kind}: missing field ${name}`);
    if (t.type.startsWith("uint")) return BigInt(v);
    if (t.type === "address") return (v as string).toLowerCase() as Address;
    if (t.type === "address[]") return (v as string[]).map((x) => x.toLowerCase() as Address);
    if (t.type === "bytes" || t.type === "bytes32") return hex(v as Uint8Array | string);
    if (t.type === "bytes32[]") return (v as (Uint8Array | string)[]).map((x) => hex(x));
    return v;
  });
  const abi = encodeAbiParameters(
    layout.map(([, t]) => t) as any,
    values as any,
  );
  const out = concatBytes(MAGIC, new Uint8Array([KIND[kind]]), bytes(abi));
  if (out.length > MAX_POST) throw new PostTooLarge(`${kind} post is ${out.length} bytes (> ${MAX_POST})`);
  return out;
}

const KIND_BY_BYTE = new Map<number, KindName>(Object.entries(KIND).map(([k, v]) => [v, k as KindName]));

/** Undefined for anything that is not a well-formed LAZARUS post (never throws). */
export function decodePost(data: Uint8Array): Post | undefined {
  if (data.length < 5 || data[0] !== MAGIC[0] || data[1] !== MAGIC[1] || data[2] !== MAGIC[2] || data[3] !== MAGIC[3]) return undefined;
  const kind = KIND_BY_BYTE.get(data[4]);
  if (!kind) return undefined;
  try {
    const layout = LAYOUT[kind];
    const vals = decodeAbiParameters(layout.map(([, t]) => t) as any, hex(data.subarray(5)));
    const body: Body = {};
    layout.forEach(([name, t], i) => {
      const v = (vals as any)[i];
      body[name] = t.type === "address" ? (v as string).toLowerCase() : t.type === "address[]" ? (v as string[]).map((x) => x.toLowerCase()) : v;
    });
    return { kind, body };
  } catch {
    return undefined;
  }
}

/** Checkpoint id = keccak256(post bytes). */
export const postId = (post: Uint8Array): Hex => keccak256(post);

// ───────────── digests (ICD §6.3) ─────────────

export const TYPEHASH = {
  REG: keccak256(toBytes("Lazarus/Register/v1")),
  HB: keccak256(toBytes("Lazarus/Heartbeat/v1")),
  AP: keccak256(toBytes("Lazarus/Approval/v1")),
  RC: keccak256(toBytes("Lazarus/Resurrection/v1")),
  OA: keccak256(toBytes("Lazarus/OwnerAction/v1")),
  RET: keccak256(toBytes("Lazarus/Retire/v1")),
};

export interface Domain {
  chainId: number;
  control: Address;
}

const enc = (types: string[], values: unknown[]) =>
  keccak256(encodeAbiParameters(types.map((type) => ({ type })) as any, values as any));

export function dReg(d: Domain, x: { agentId: Hex; ownerPubkey: Uint8Array; hosts: Address[]; threshold: number; wallet: Hex; leaseBlocks: bigint; graceBlocks: bigint }): Hex {
  const ownerKeyHash = keccak256(x.ownerPubkey);
  const hostsHash = keccak256(encodeAbiParameters([{ type: "address[]" }], [x.hosts.map((h) => h.toLowerCase() as Address)]));
  return enc(
    ["bytes32", "uint256", "address", "bytes32", "bytes32", "bytes32", "uint8", "bytes32", "uint64", "uint64"],
    [TYPEHASH.REG, BigInt(d.chainId), d.control, x.agentId, ownerKeyHash, hostsHash, x.threshold, x.wallet, x.leaseBlocks, x.graceBlocks],
  );
}

export function dHb(d: Domain, x: { agentId: Hex; epoch: bigint; seq: bigint; host: Address; leaseUntil: bigint; checkpoint: Hex }): Hex {
  return enc(
    ["bytes32", "uint256", "address", "bytes32", "uint64", "uint64", "address", "uint64", "bytes32"],
    [TYPEHASH.HB, BigInt(d.chainId), d.control, x.agentId, x.epoch, x.seq, x.host, x.leaseUntil, x.checkpoint],
  );
}

export function dAp(d: Domain, x: { agentId: Hex; newEpoch: bigint; candidate: Address; checkpoint: Hex; newWallet: Hex; approver: Address }): Hex {
  return enc(
    ["bytes32", "uint256", "address", "bytes32", "uint64", "address", "bytes32", "bytes32", "address"],
    [TYPEHASH.AP, BigInt(d.chainId), d.control, x.agentId, x.newEpoch, x.candidate, x.checkpoint, x.newWallet, x.approver],
  );
}

export function dRc(d: Domain, x: { agentId: Hex; oldEpoch: bigint; newEpoch: bigint; oldHost: Address; newHost: Address; fromCheckpoint: Hex; oldWallet: Hex; newWallet: Hex; takeoverTx: Hex }): Hex {
  return enc(
    ["bytes32", "uint256", "address", "bytes32", "uint64", "uint64", "address", "address", "bytes32", "bytes32", "bytes32", "bytes32"],
    [TYPEHASH.RC, BigInt(d.chainId), d.control, x.agentId, x.oldEpoch, x.newEpoch, x.oldHost, x.newHost, x.fromCheckpoint, x.oldWallet, x.newWallet, x.takeoverTx],
  );
}

export function dOa(d: Domain, x: { agentId: Hex; action: number; nonce: bigint; params: Hex }): Hex {
  return enc(
    ["bytes32", "uint256", "address", "bytes32", "uint8", "uint64", "bytes32"],
    [TYPEHASH.OA, BigInt(d.chainId), d.control, x.agentId, x.action, x.nonce, keccak256(x.params)],
  );
}

export function dRet(d: Domain, x: { agentId: Hex; nonce: bigint }): Hex {
  return enc(["bytes32", "uint256", "address", "bytes32", "uint64"], [TYPEHASH.RET, BigInt(d.chainId), d.control, x.agentId, x.nonce]);
}

export function agentIdFor(name: string, ownerPubkey: Uint8Array): Hex {
  return keccak256(toBytes(`lazarus-agent:${name}:${keccak256(ownerPubkey)}`));
}

// owner-action params
export const encRewind = (taintedSources: Hex[]) => encodeAbiParameters([{ type: "bytes32[]" }], [taintedSources]);
export const encForget = (memEpoch: bigint) => encodeAbiParameters([{ type: "uint64" }], [memEpoch]);
export const encWithdraw = (recipient: string, amountUqor: bigint) => encodeAbiParameters([{ type: "string" }, { type: "uint64" }], [recipient, amountUqor]);
export const decRewind = (p: Hex) => decodeAbiParameters([{ type: "bytes32[]" }], p)[0] as Hex[];
export const decForget = (p: Hex) => decodeAbiParameters([{ type: "uint64" }], p)[0] as bigint;
export const decWithdraw = (p: Hex) => {
  const [recipient, amount] = decodeAbiParameters([{ type: "string" }, { type: "uint64" }], p);
  return { recipient: recipient as string, amountUqor: amount as bigint };
};
