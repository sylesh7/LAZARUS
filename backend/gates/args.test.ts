import { describe, expect, it } from "vitest";
import { parseGateArgs } from "./args.js";

describe("gate args", () => {
  it("parses phase and flags", () => {
    const a = parseGateArgs(["5", "--unit-only", "--redo", "p03-register"]);
    expect(a.upTo).toBe(5);
    expect(a.unitOnly).toBe(true);
    expect([...a.redo]).toEqual(["p03-register"]);
  });
  it("rejects a bad phase", () => {
    expect(() => parseGateArgs(["99"])).toThrow(/usage/);
  });
});
