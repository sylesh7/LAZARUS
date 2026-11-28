import type { Hex } from "viem";
import { ACTION, dOa, encodePost } from "./codec.js";
import { domain } from "./control.js";
import type { AgentObservation } from "./observe.js";

/** Next owner nonce = 1 + highest valid nonce seen (owner actions are strictly increasing). */
export function nextOwnerNonce(o: AgentObservation): bigint {
  let m = 0n;
  for (const a of o.ownerActions) if (a.valid && a.nonce > m) m = a.nonce;
  return m + 1n;
}

export function ownerActionDigest(agentId: Hex, action: number, nonce: bigint, params: Hex): Hex {
  return dOa(domain(), { agentId, action, nonce, params });
}

export function ownerActionPost(agentId: Hex, action: number, nonce: bigint, params: Hex, ownerSig: Hex): Uint8Array {
  return encodePost("OWNER_ACTION", { agentId, action: BigInt(action), nonce, params, ownerSig });
}

/**
 * Valid owner actions the holder has not acknowledged with a SURGERY post, so
 * each one is applied at most once however often the holder restarts or the
 * agent changes hands. PAUSE and RESUME are excluded: they are lease state read
 * by `observe`, not work for the holder to do.
 */
export function pendingOwnerActions(o: AgentObservation, feedPosts: { post?: { kind: string; body: any } }[]) {
  const acked = new Set(
    feedPosts.filter((e) => e.post?.kind === "SURGERY").map((e) => String(e.post!.body.actionDigest).toLowerCase()),
  );
  return o.ownerActions.filter(
    (a) => a.valid && !acked.has(a.digest.toLowerCase()) && a.action !== ACTION.PAUSE && a.action !== ACTION.RESUME,
  );
}
