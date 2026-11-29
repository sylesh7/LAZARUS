// MOCK: stands in for the WebAuthn ceremonies in lib/passkey.ts, so the owner flow can be tested
// on any machine without Touch ID / Windows Hello / PRF support.
//
// What is fake: the passkey prompt and its PRF output (32 random bytes per credential, kept in
// localStorage under lazarus.mock.prf). What stays real: everything after it. lib/owner.ts derives
// the ML-DSA-87 owner key from that PRF output, signs the proof of possession and every approval,
// and mock/server.ts verifies those signatures with the stored public key.
import type {
  AuthenticationResponseJSON, PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON, RegistrationResponseJSON,
} from "@simplewebauthn/browser";

const KEY = "lazarus.mock.prf";
const b64u = (n: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));

type Store = { last?: string; prf: Record<string, string> };
const load = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "") as Store;
  } catch {
    return { prf: {} };
  }
};
/** A fresh copy every time: lib/approve.ts zeroes the buffer after use. */
const prfCopy = (hex: string): ArrayBuffer => fromHex(hex).buffer as ArrayBuffer;
const pause = () => new Promise((r) => setTimeout(r, 450)); // stands in for the fingerprint prompt

export async function checkSupport(): Promise<void> {}

export async function createOwnerPasskey(_options: PublicKeyCredentialCreationOptionsJSON): Promise<{ response: RegistrationResponseJSON; prf: ArrayBuffer }> {
  await pause();
  const id = b64u(16);
  const s = load();
  s.prf[id] = toHex(crypto.getRandomValues(new Uint8Array(32)));
  s.last = id;
  localStorage.setItem(KEY, JSON.stringify(s));
  const response = {
    id,
    rawId: id,
    type: "public-key",
    response: { clientDataJSON: b64u(64), attestationObject: b64u(128), transports: ["internal"] },
    clientExtensionResults: {},
    authenticatorAttachment: "platform",
  } as RegistrationResponseJSON;
  return { response, prf: prfCopy(s.prf[id]) };
}

export async function assertWithPrf(options: PublicKeyCredentialRequestOptionsJSON): Promise<{ response: AuthenticationResponseJSON; prf: ArrayBuffer }> {
  await pause();
  const s = load();
  const id = options.allowCredentials?.[0]?.id ?? s.last;
  if (!id || !s.prf[id]) throw new Error("No mock passkey on this device. Set up the owner on /owner first.");
  const response = {
    id,
    rawId: id,
    type: "public-key",
    response: { clientDataJSON: b64u(64), authenticatorData: b64u(37), signature: b64u(70) },
    clientExtensionResults: {},
    authenticatorAttachment: "platform",
  } as AuthenticationResponseJSON;
  return { response, prf: prfCopy(s.prf[id]) };
}
