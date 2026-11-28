import { describe, expect, it } from "vitest";
import { MemoryGraph, makeNode } from "@lazarus/core/memory";
import { SUSPICIOUS } from "../src/runtime.js";
import { PAGES } from "../../content/src/pages.js";

describe("memory graph", () => {
  it("ids are content-addressed and the root is order-independent", () => {
    const a = makeNode({ kind: "source", parents: [], content: "a", step: 0, epoch: "1" });
    const b = makeNode({ kind: "summary", parents: [a.id], content: "b", step: 0, epoch: "1" });
    const g1 = MemoryGraph.from([a, b]);
    const g2 = new MemoryGraph();
    g2.add(a);
    g2.add(b);
    expect(g1.root()).toBe(g2.root());
    expect(() => new MemoryGraph().add(b)).toThrow(/parent/);
  });
  it("only page 4 is flagged suspicious", () => {
    expect(PAGES.filter((p) => SUSPICIOUS.test(p.text)).map((p) => p.id)).toEqual([4]);
  });
});
