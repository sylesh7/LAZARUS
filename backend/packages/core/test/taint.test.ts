import { describe, expect, it } from "vitest";
import { makeNode } from "../src/memory.js";
import { descendants, forgetRoots, surgery } from "../src/taint.js";

const src = (p: number, mem = "1") =>
  makeNode({
    kind: "source",
    parents: [],
    content: `page ${p}`,
    source: { url: `lazarus-content://pages/${p}`, sha256: ("0x" + "00".repeat(32)) as any },
    step: p - 1,
    epoch: "1",
    mem,
  });
const sum = (s: ReturnType<typeof src>, mem = "1") =>
  makeNode({ kind: "summary", parents: [s.id], content: `sum ${s.content}`, step: s.step, epoch: "1", mem });

describe("taint", () => {
  const s1 = src(1),
    s4 = src(4),
    s5 = src(5, "2");
  const m1 = sum(s1),
    m4 = sum(s4),
    m5 = sum(s5, "2");
  const report = makeNode({ kind: "report", parents: [m1.id, m4.id, m5.id], content: "r", step: 6, epoch: "1", mem: "2" });
  const nodes = [s1, s4, s5, m1, m4, m5, report];
  const st = { task: { title: "t", pages: [1, 2, 3, 4, 5, 6], skip: [] as number[] }, step: 7, nodes, done: true };

  it("closure of the poisoned source includes its summary and the report, nothing else", () => {
    const d = descendants(nodes, [s4.id]);
    expect([...d].sort()).toEqual([s4.id, m4.id, report.id].sort());
  });

  it("surgery keeps clean work, skips page 4 forever, and regenerates the report", () => {
    const r = surgery(st, [s4.id]);
    expect(r.removed.sort()).toEqual([s4.id, m4.id, report.id].sort());
    expect(r.state.nodes.map((n) => n.id).sort()).toEqual([s1.id, s5.id, m1.id, m5.id].sort());
    expect(r.state.task.skip).toEqual([4]);
    expect(r.state.done).toBe(false);
    expect(r.state.step).toBe(6);
  });

  it("forget roots = nodes first written under that memory epoch", () => {
    expect(forgetRoots(nodes, 2n).sort()).toEqual([s5.id, m5.id, report.id].sort());
  });

  it("an unknown root removes nothing", () => {
    expect(surgery(st, [("0x" + "99".repeat(32)) as any]).removed).toEqual([]);
  });

  it("surgery never leaves an orphan: every kept node's parents are kept too", () => {
    // The invariant MemoryGraph.add enforces on a live append and MemoryGraph.from
    // enforces on restore. If the closure were computed over parent edges rather
    // than child edges this would fail, and the next restore would throw
    // "parent … missing" on a host that has no way to recover (the D17 failure).
    const r = surgery(st, [s1.id]);
    const kept = new Set(r.state.nodes.map((n) => n.id));
    for (const n of r.state.nodes) for (const p of n.parents) expect(kept.has(p)).toBe(true);
  });

  it("is idempotent: applying the same rewind twice removes nothing the second time", () => {
    const once = surgery(st, [s4.id]);
    const twice = surgery(once.state, [s4.id]);
    expect(twice.removed).toEqual([]);
    expect(twice.state.task.skip).toEqual([4]);
  });
});
