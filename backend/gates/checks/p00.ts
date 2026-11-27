import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p00-gate-selftest", title: "gate runner parses its arguments", kind: "unit", files: ["gates/args.test.ts"] },
];
