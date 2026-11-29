import { describe, expect, it } from "vitest";
import type { MemoryNodeView } from "@/lib/types";
import { descendants, forgetRoots, memEpochs } from "@/lib/taint";

const n = (id: string, kind: MemoryNodeView["kind"], parents: string[], mem = "1", flags: string[] = []): MemoryNodeView => ({ id, kind, parents, preview: id, flags, mem, step: 0 });
const s1 = n("0xs1", "source", []), s4 = n("0xs4", "source", [], "1", ["suspicious"]), s5 = n("0xs5", "source", [], "2");
const m1 = n("0xm1", "summary", ["0xs1"]), m4 = n("0xm4", "summary", ["0xs4"]), m5 = n("0xm5", "summary", ["0xs5"], "2");
const rep = n("0xr", "report", ["0xm1", "0xm4", "0xm5"], "2");
const nodes = [s1, s4, s5, m1, m4, m5, rep];

describe("taint (must match the holder)", () => {
  it("rewinding the poisoned source removes it, its summary and the report only", () => {
    expect([...descendants(nodes, ["0xs4"])].sort()).toEqual(["0xm4", "0xr", "0xs4"]);
  });
  it("forget epoch 2 removes what was first written then, plus descendants", () => {
    const roots = forgetRoots(nodes, "2");
    expect(roots.sort()).toEqual(["0xm5", "0xr", "0xs5"]);
    expect([...descendants(nodes, roots)].sort()).toEqual(["0xm5", "0xr", "0xs5"]);
  });
  it("unknown roots remove nothing", () => {
    expect(descendants(nodes, ["0xzz"]).size).toBe(0);
  });
  it("memory epochs are counted", () => {
    expect(memEpochs(nodes)).toEqual([{ mem: "1", count: 4 }, { mem: "2", count: 3 }]);
  });
});
