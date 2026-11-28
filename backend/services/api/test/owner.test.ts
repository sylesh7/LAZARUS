import { describe, expect, it } from "vitest";
import { generatePqcKeypair } from "@qorechain/sdk";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { keccak256, toBytes } from "viem";
import { signDigest, verifyDigest } from "@lazarus/core/pq";
import { bytes } from "@lazarus/core/bytes";
import { popDigest } from "../src/owner.js";

/**
 * WebAuthn itself is exercised end to end on a real MacBook from the frontend.
 * What is testable offline is the part that makes the two factors mean
 * anything: that Touch ID is challenged with the action digest itself, and that
 * the ML-DSA-87 signature is bound to the same digest.
 */
describe("owner two-factor", () => {
  it("the WebAuthn challenge is exactly the 32-byte action digest", async () => {
    const digest = keccak256(toBytes("action"));
    const opts = await generateAuthenticationOptions({ rpID: "localhost", userVerification: "required", challenge: bytes(digest) });
    expect(opts.challenge).toBe(isoBase64URL.fromBuffer(bytes(digest)));
    expect(opts.userVerification).toBe("required");
    // A 32-byte challenge is what a signed digest must be; anything longer
    // would mean the fingerprint approved a different shape of thing.
    expect(bytes(digest).length).toBe(32);
  });

  it("the ML-DSA-87 owner signature binds to the same digest", () => {
    const kp = generatePqcKeypair();
    const digest = keccak256(toBytes("action"));
    const sig = signDigest(kp.secretKey, digest);
    expect(verifyDigest(kp.publicKey, digest, sig)).toBe(true);
    expect(verifyDigest(kp.publicKey, keccak256(toBytes("other")), sig)).toBe(false);
  });

  it("another owner key cannot approve this action", () => {
    const mine = generatePqcKeypair();
    const theirs = generatePqcKeypair();
    const digest = keccak256(toBytes("action"));
    expect(verifyDigest(mine.publicKey, digest, signDigest(theirs.secretKey, digest))).toBe(false);
  });

  it("proof of possession is bound to one credential id", () => {
    const kp = generatePqcKeypair();
    const sig = signDigest(kp.secretKey, popDigest("credential-A"));
    expect(verifyDigest(kp.publicKey, popDigest("credential-A"), sig)).toBe(true);
    // Otherwise a captured PoP could be replayed to pair this owner key with
    // somebody else's passkey.
    expect(verifyDigest(kp.publicKey, popDigest("credential-B"), sig)).toBe(false);
  });
});
