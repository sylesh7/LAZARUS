/** uqor string/bigint → "5.000 QOR". Exact (bigint), never floating point. */
export function qor(uqor: string | bigint | number | undefined, dp = 3): string {
  if (uqor === undefined || uqor === "") return "—";
  let v: bigint;
  try {
    v = BigInt(uqor);
  } catch {
    return "—";
  }
  const neg = v < 0n;
  if (neg) v = -v;
  const whole = v / 1_000_000n;
  const frac = (v % 1_000_000n).toString().padStart(6, "0").slice(0, dp);
  return `${neg ? "-" : ""}${whole.toLocaleString("en-US")}${dp > 0 ? "." + frac : ""} QOR`;
}

/** "0x1234…abcd" */
export function short(v: string, head = 6, tail = 4): string {
  if (!v) return "";
  if (v.length <= head + tail + 1) return v;
  return `${v.slice(0, head)}…${v.slice(-tail)}`;
}

export const num = (v: string | number | bigint | undefined) => (v === undefined ? "—" : BigInt(v).toLocaleString("en-US"));

/** blocks left in the lease (negative = expired by that many blocks) */
export function blocksLeft(leaseUntil: string, tip: string): number {
  return Number(BigInt(leaseUntil) - BigInt(tip));
}

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour12: false });

export function seconds(n: number | undefined): string {
  if (n === undefined || !Number.isFinite(n)) return "—";
  return `${n.toFixed(1)} s`;
}

export function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** QOR text → uqor bigint. Accepts "1", "1.5", "0.000001". Returns undefined if invalid. */
export function parseQor(text: string): bigint | undefined {
  const t = text.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(t)) return undefined;
  const [w, f = ""] = t.split(".");
  return BigInt(w) * 1_000_000n + BigInt(f.padEnd(6, "0"));
}

export const isQorAddress = (a: string) => /^qor1[02-9ac-hj-np-z]{38,58}$/.test(a.trim());
