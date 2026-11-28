import type { Check } from "../types.js";
export const checks: Check[] = [
  { id: "p24-takeover-unit", title: "share release round-trip + request timing", kind: "unit", files: ["services/host/test/takeover.test.ts"] },
];
