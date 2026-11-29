import {
  base64URLStringToBuffer, browserSupportsWebAuthn, platformAuthenticatorIsAvailable, startAuthentication, startRegistration,
  type AuthenticationResponseJSON, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { PRF_SALT } from "./owner";
import { MOCK } from "@/mock"; // MOCK: remove with the mock/ folder

export class PasskeyError extends Error {
  constructor(public code: "unsupported" | "no-platform" | "prf-unsupported" | "cancelled" | "wrong-passkey" | "other", message: string) {
    super(message);
  }
}

type PrfExt = { prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } } };

/** Take the PRF output out of a response and blank the extension results (never send PRF to the server). */
function takePrf(resp: { clientExtensionResults: unknown }): { first?: ArrayBuffer; enabled?: boolean } {
  const ext = (resp.clientExtensionResults ?? {}) as PrfExt;
  const out = { first: ext.prf?.results?.first, enabled: ext.prf?.enabled };
  (resp as { clientExtensionResults: object }).clientExtensionResults = {};
  return out;
}

function mapError(e: unknown): PasskeyError {
  if (e instanceof PasskeyError) return e;
  const name = (e as { name?: string })?.name ?? "";
  if (name === "NotAllowedError" || name === "AbortError") return new PasskeyError("cancelled", "Touch ID was cancelled or timed out.");
  if (name === "InvalidStateError") return new PasskeyError("other", "This device already has a LAZARUS passkey for this site. Use it, or delete it in your password manager.");
  return new PasskeyError("other", (e as Error)?.message ?? String(e));
}

export async function checkSupport(): Promise<void> {
  if (MOCK) return (await import("@/mock/passkey")).checkSupport(); // MOCK
  if (!browserSupportsWebAuthn()) throw new PasskeyError("unsupported", "This browser does not support passkeys.");
  if (!(await platformAuthenticatorIsAvailable())) throw new PasskeyError("no-platform", "No built-in authenticator (Touch ID / Windows Hello) is available on this device.");
}

/** Create the owner passkey and get its PRF output (one or two prompts depending on the platform). */
export async function createOwnerPasskey(options: PublicKeyCredentialCreationOptionsJSON): Promise<{ response: RegistrationResponseJSON; prf: ArrayBuffer }> {
  if (MOCK) return (await import("@/mock/passkey")).createOwnerPasskey(options); // MOCK
  let response: RegistrationResponseJSON;
  try {
    response = await startRegistration({
      optionsJSON: { ...options, extensions: { ...(options.extensions ?? {}), prf: { eval: { first: PRF_SALT } } } as never },
    });
  } catch (e) {
    throw mapError(e);
  }
  const { first, enabled } = takePrf(response);
  if (first) return { response, prf: first };
  if (enabled === false) throw new PasskeyError("prf-unsupported", "This passkey provider does not support the PRF extension, so it cannot hold an owner key. Try the system passkey manager in Chrome or Safari.");
  // Some platforms only return PRF on assertion: ask once more, locally (nothing goes to the server).
  return { response, prf: await prfOnly(response.rawId) };
}

async function prfOnly(rawIdB64: string): Promise<ArrayBuffer> {
  let cred: PublicKeyCredential | null;
  try {
    cred = (await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rpId: location.hostname,
        allowCredentials: [{ id: base64URLStringToBuffer(rawIdB64), type: "public-key" }],
        userVerification: "required",
        extensions: { prf: { eval: { first: PRF_SALT } } } as AuthenticationExtensionsClientInputs,
      },
    })) as PublicKeyCredential | null;
  } catch (e) {
    throw mapError(e);
  }
  const first = (cred?.getClientExtensionResults() as PrfExt | undefined)?.prf?.results?.first;
  if (!first) throw new PasskeyError("prf-unsupported", "This passkey provider does not return PRF output, so it cannot hold an owner key.");
  return first;
}

/** One Touch ID: the WebAuthn assertion over the action digest AND the PRF output for the owner key. */
export async function assertWithPrf(options: PublicKeyCredentialRequestOptionsJSON): Promise<{ response: AuthenticationResponseJSON; prf: ArrayBuffer }> {
  if (MOCK) return (await import("@/mock/passkey")).assertWithPrf(options); // MOCK
  let response: AuthenticationResponseJSON;
  try {
    response = await startAuthentication({
      optionsJSON: { ...options, extensions: { ...(options.extensions ?? {}), prf: { eval: { first: PRF_SALT } } } as never },
    });
  } catch (e) {
    throw mapError(e);
  }
  const { first } = takePrf(response);
  if (!first) throw new PasskeyError("prf-unsupported", "Touch ID succeeded but returned no PRF output. Use the passkey you set up on /owner.");
  return { response, prf: first };
}
