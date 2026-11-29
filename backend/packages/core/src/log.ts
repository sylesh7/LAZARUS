import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { EVIDENCE_FILE, NET } from "./env.js";

export type Logger = (event: string, fields?: Record<string, unknown>) => void;

const big = (_k: string, v: unknown) => (typeof v === "bigint" ? v.toString() : v);

export function logger(service: string): Logger {
  return (event, fields = {}) => {
    process.stdout.write(JSON.stringify({ t: new Date().toISOString(), svc: service, ev: event, ...fields }, big) + "\n");
  };
}

/** Append one evidence line; Phase 34 turns these into docs/EVIDENCE.md. */
export function evidence(kind: string, txHash: string, fields: Record<string, unknown> = {}): void {
  mkdirSync(dirname(EVIDENCE_FILE), { recursive: true });
  const url = /^0x[0-9a-f]{64}$/i.test(txHash)
    ? `${NET.explorer}/tx/${txHash}`
    : `${NET.explorer}/tx/${txHash.toUpperCase()}`;
  // D23: the structural keys go LAST so a caller's `fields` can never shadow
  // them. They used to come first, and `evidence("incident-report", tx, { kind,
  // … })` in reports.ts therefore overwrote the evidence kind with the REPORT
  // kind — every incident report landed in the pack labelled "resurrection" or
  // "surgery", so `p34-evidence-complete` could never find an incident-report
  // and the evidence pack silently misreported what it held. Spread first,
  // then assert the fields that define the record.
  appendFileSync(
    EVIDENCE_FILE,
    JSON.stringify({ ...fields, t: new Date().toISOString(), kind, txHash, url }, big) + "\n",
  );
}
