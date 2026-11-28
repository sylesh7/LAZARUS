import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { keccak256, toBytes, type Hex } from "viem";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { verifyDigest } from "@lazarus/core/pq";
import { bytes, hex } from "@lazarus/core/bytes";
import { owners, ownerById, saveOwners, updateCounter, type OwnerRec } from "./store.js";

export const RP_ID = process.env.LZ_RP_ID ?? "localhost";
export const ORIGINS = (process.env.LZ_ORIGIN ?? "http://localhost:5173").split(",").map((s) => s.trim());

/** Pending WebAuthn ceremonies (in memory; 5 min). */
const regChallenges = new Map<string, { challenge: string; name: string; at: number }>();

export interface PendingApproval {
  id: string;
  ownerId: string;
  digest: Hex;
  challenge: string;
  at: number;
  onApproved: (ownerSig: Hex) => Promise<unknown>; // what to do once both factors verify
  describe: Record<string, unknown>; // human summary shown in the UI before Touch ID
}
export const approvals = new Map<string, PendingApproval>();
const fresh = (at: number) => Date.now() - at < 5 * 60_000;

export const popDigest = (credentialId: string) => keccak256(toBytes(`lazarus/owner-pop/v1|${credentialId}`));

/**
 * Two independent approvals for every owner action:
 *
 *  1. a WebAuthn assertion with user verification — Touch ID — whose CHALLENGE
 *     IS the 32-byte action digest, so the fingerprint approves this exact
 *     action and nothing else;
 *  2. an ML-DSA-87 signature over the same digest by the owner key.
 *
 * Only (2) is trusted by the hosts and the contract. (1) is a P-256
 * human-presence proof checked here and nowhere else — a passkey is not
 * quantum-safe and must never be the thing that authorises state. Said again in
 * THREAT_MODEL.md, because it is the easiest thing in this system to get wrong.
 */
export function ownerRoutes(app: FastifyInstance) {
  /** Step 1 of owner setup: passkey creation options (platform authenticator, user verification required). */
  app.post<{ Body: { name: string } }>("/v1/owner/register/options", async (req) => {
    const name = req.body?.name || "owner";
    const options = await generateRegistrationOptions({
      rpName: "LAZARUS",
      rpID: RP_ID,
      userName: name,
      attestationType: "none",
      authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" },
    });
    const ticket = randomUUID();
    regChallenges.set(ticket, { challenge: options.challenge, name, at: Date.now() });
    for (const [k, v] of regChallenges) if (!fresh(v.at)) regChallenges.delete(k);
    return { ticket, options };
  });

  /** Step 2: verify the passkey AND that the browser holds the ML-DSA-87 owner key (proof of possession). */
  app.post<{ Body: { ticket: string; response: any; ownerPubkey: Hex; popSig: Hex } }>("/v1/owner/register/verify", async (req, reply) => {
    const t = regChallenges.get(req.body.ticket);
    if (!t || !fresh(t.at)) return reply.code(400).send({ error: "registration expired; start again" });
    const v = await verifyRegistrationResponse({
      response: req.body.response,
      expectedChallenge: t.challenge,
      expectedOrigin: ORIGINS,
      expectedRPID: RP_ID,
      requireUserVerification: true,
    });
    if (!v.verified || !v.registrationInfo) return reply.code(400).send({ error: "passkey not verified" });
    const cred = v.registrationInfo.credential;
    const pk = bytes(req.body.ownerPubkey);
    if (pk.length !== 2592) return reply.code(400).send({ error: "owner key must be ML-DSA-87 (2,592 bytes)" });
    if (!verifyDigest(pk, popDigest(cred.id), req.body.popSig)) return reply.code(400).send({ error: "ML-DSA-87 proof of possession failed" });
    const rec: OwnerRec = {
      ownerId: randomUUID(),
      name: t.name,
      pubkey: hex(pk),
      credential: {
        id: cred.id,
        publicKey: hex(cred.publicKey),
        counter: cred.counter,
        transports: cred.transports as string[] | undefined,
      },
      createdAt: new Date().toISOString(),
    };
    saveOwners([...owners(), rec]);
    regChallenges.delete(req.body.ticket);
    return { ownerId: rec.ownerId, ownerKeyHash: keccak256(pk) };
  });

  /** Second half of every owner action: verify Touch ID (challenge = digest) + ML-DSA-87 signature, then act. */
  app.post<{ Body: { approvalId: string; webauthn: any; ownerSig: Hex } }>("/v1/approvals/submit", async (req, reply) => {
    const p = approvals.get(req.body.approvalId);
    if (!p || !fresh(p.at)) return reply.code(400).send({ error: "approval expired; prepare again" });
    const o = ownerById(p.ownerId);
    if (!o) return reply.code(400).send({ error: "unknown owner" });
    const v = await verifyAuthenticationResponse({
      response: req.body.webauthn,
      expectedChallenge: p.challenge,
      expectedOrigin: ORIGINS,
      expectedRPID: RP_ID,
      credential: {
        id: o.credential.id,
        publicKey: bytes(o.credential.publicKey),
        counter: o.credential.counter,
        transports: o.credential.transports as any,
      },
      requireUserVerification: true,
    });
    if (!v.verified || !v.authenticationInfo.userVerified) return reply.code(401).send({ error: "Touch ID not verified" });
    updateCounter(o.ownerId, v.authenticationInfo.newCounter);
    if (!verifyDigest(bytes(o.pubkey), p.digest, req.body.ownerSig)) return reply.code(401).send({ error: "ML-DSA-87 owner signature invalid" });
    // Delete BEFORE acting: an action that throws half way must not be
    // replayable by resubmitting the same approval.
    approvals.delete(p.id);
    const result = await p.onApproved(req.body.ownerSig);
    return { ok: true, result };
  });

  /** What is waiting for a fingerprint right now (the UI shows this before prompting). */
  app.get("/v1/approvals", async () => {
    for (const [k, v] of approvals) if (!fresh(v.at)) approvals.delete(k);
    return [...approvals.values()].map((p) => ({ approvalId: p.id, digest: p.digest, describe: p.describe, at: new Date(p.at).toISOString() }));
  });
}

/** Create a pending approval whose WebAuthn challenge IS the action digest. */
export async function prepareApproval(
  owner: OwnerRec,
  digest: Hex,
  describe: Record<string, unknown>,
  onApproved: PendingApproval["onApproved"],
) {
  const options = await generateAuthenticationOptions({
    rpID: RP_ID,
    allowCredentials: [{ id: owner.credential.id, transports: owner.credential.transports as any }],
    userVerification: "required",
    challenge: bytes(digest),
  });
  // If this ever drifts, Touch ID would be approving something other than the
  // action — the one failure that makes the whole two-factor story a lie. Check
  // it before the approval is stored, not after.
  if (options.challenge !== isoBase64URL.fromBuffer(bytes(digest))) throw new Error("challenge encoding mismatch");
  const id = randomUUID();
  approvals.set(id, { id, ownerId: owner.ownerId, digest, challenge: options.challenge, at: Date.now(), onApproved, describe });
  return { approvalId: id, digest, webauthn: options, describe };
}
