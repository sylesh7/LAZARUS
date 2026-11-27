import type { Hex } from "viem";

/** Our one hex convention: 0x-prefixed, lowercase. Accepts bytes or hex with/without 0x. */
export function hex(v: Uint8Array | string): Hex {
  const s = typeof v === "string" ? v.replace(/^0x/i, "") : Buffer.from(v).toString("hex");
  if (!/^[0-9a-fA-F]*$/.test(s)) throw new Error(`not hex: ${String(v).slice(0, 20)}…`);
  return `0x${s.toLowerCase()}` as Hex;
}

export function bytes(h: string | Uint8Array): Uint8Array {
  if (h instanceof Uint8Array) return h;
  const s = h.replace(/^0x/i, "");
  if (s.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(s)) throw new Error(`bad hex: ${h.slice(0, 20)}…`);
  return Uint8Array.from(Buffer.from(s, "hex"));
}

export const eqHex = (a: Uint8Array | string, b: Uint8Array | string) => hex(a) === hex(b);

/** Empty or all-zero → true (an empty withdrawals root and a zero root mean "none"). */
export const isZeroHex = (h: Uint8Array | string | undefined) => !h || /^0x0*$/.test(hex(h));

export const ZERO32 = `0x${"00".repeat(32)}` as Hex;

export const utf8 = (s: string) => new TextEncoder().encode(s);

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

/** Overwrite a secret in place (best effort in a GC language). */
export function wipe(b: Uint8Array | undefined): void {
  if (b) b.fill(0);
}

export const uqorToQor = (u: bigint) => `${(Number(u) / 1e6).toFixed(6)} QOR`;
