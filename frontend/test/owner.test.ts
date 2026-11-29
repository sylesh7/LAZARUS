import { describe, expect, it } from "vitest";
import { generatePqcKeypair, pqcVerify } from "@qorechain/sdk";
import { bytesToHex, hexToBytes, keccak256, toBytes } from "viem";
import { PRF_SALT, ownerKeyFromPrf, ownerKeyHash, popDigest, signDigest } from "@/lib/owner";

describe("owner key", () => {
  const prf = new Uint8Array(32).map((_, i) => i + 1);

  it("PRF salt and PoP digest are the agreed constants", () => {
    expect(bytesToHex(PRF_SALT)).toBe("0x8a6c1e2a6c4e5d8a1e1bb95f992458277c0cb62cfa3985e2387b420cbc84ba8e");
    expect(popDigest("test-credential")).toBe("0x843821dd8c0fad04163e506e288891831be19ff903282c9cd3b603ca5c1bf9e9");
    expect(popDigest("x")).toBe(keccak256(toBytes("lazarus/owner-pop/v1|x")));
  });

  it("same PRF → same key; matches the SDK's seeded keygen byte for byte", () => {
    const a = ownerKeyFromPrf(prf.slice());
    const b = ownerKeyFromPrf(prf.slice());
    expect(bytesToHex(a.publicKey)).toBe(bytesToHex(b.publicKey));
    expect(bytesToHex(a.publicKey)).toBe(bytesToHex(generatePqcKeypair(prf.slice(0, 32)).publicKey));
    expect(a.publicKey.length).toBe(2592);
  });

  it("the browser signature verifies with the SDK the backend uses", () => {
    const k = ownerKeyFromPrf(prf.slice());
    const digest = keccak256(toBytes("Lazarus/OwnerAction/v1 test"));
    const sig = signDigest(k.secretKey, digest);
    expect(hexToBytes(sig).length).toBe(4627);
    expect(pqcVerify(k.publicKey, hexToBytes(digest), hexToBytes(sig))).toBe(true);
    expect(pqcVerify(k.publicKey, hexToBytes(keccak256(toBytes("other"))), hexToBytes(sig))).toBe(false);
  });

  it("ownerKeyHash is keccak256 of the public key (what the contract stores)", () => {
    const k = ownerKeyFromPrf(prf.slice());
    expect(ownerKeyHash(k.publicKey)).toBe(keccak256(k.publicKey));
  });
});
