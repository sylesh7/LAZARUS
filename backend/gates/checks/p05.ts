import type { Check } from "../types.js";
export const checks: Check[] = [
  { id: "p05-codec", title: "wire codec + golden digests", kind: "unit", files: ["packages/core/test/codec.test.ts"] },
];
