import { describe, expect, it } from "vitest";
import { MemoryGraph, makeNode, type MemoryNode } from "@lazarus/core/memory";

const src = (step: number, content: string) =>
  makeNode({ kind: "source", parents: [], content, step, epoch: "1", source: { url: `http://x/${step}`, sha256: ("0x" + "11".repeat(32)) as `0x${string}` } });
const sum = (step: number, parent: MemoryNode) =>
  makeNode({ kind: "summary", parents: [parent.id], content: `summary of ${parent.content}`, step, epoch: "1", model: "test" });

describe("memory graph", () => {
  /**
   * D17 regression. A checkpoint serializes `list()`, which is sorted by
   * (step, id) — NOT topologically. Restoring must not depend on that order.
   */
  it("restores from list() order whatever way the ids happen to sort", () => {
    const live = new MemoryGraph();
    const pairs: MemoryNode[] = [];
    for (let step = 0; step < 6; step++) {
      const s = src(step, `page ${step} body`);
      const m = sum(step, s);
      live.add(s);
      live.add(m);
      pairs.push(s, m);
    }
    const summaries = live.list().filter((n) => n.kind === "summary");
    const report = makeNode({ kind: "report", parents: summaries.map((s) => s.id), content: "briefing", step: 6, epoch: "1", model: "test" });
    live.add(report);

    // at least one summary must sort BEFORE its own source, or the test proves nothing
    const serialized = live.list();
    const pos = new Map(serialized.map((n, i) => [n.id, i]));
    const inverted = serialized.some((n) => n.parents.some((p) => pos.get(p)! > pos.get(n.id)!));
    expect(inverted).toBe(true);

    const restored = MemoryGraph.from(serialized);
    expect(restored.nodes.size).toBe(serialized.length);
    expect(restored.root()).toBe(live.root());
  });

  it("a genuinely missing parent is still an error", () => {
    const s = src(0, "a");
    const m = sum(0, s);
    expect(() => MemoryGraph.from([m])).toThrow(/parent .* missing/);
  });
});
