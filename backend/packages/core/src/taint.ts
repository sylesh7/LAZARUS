import type { Hex } from "viem";
import type { MemoryNode } from "./memory.js";

/**
 * Every node reachable from `roots` by following child edges (roots included).
 *
 * This is the whole point of keeping provenance: a poisoned source does not
 * just get deleted, everything derived from it goes with it. Nothing else does.
 */
export function descendants(nodes: MemoryNode[], roots: Hex[]): Set<Hex> {
  const children = new Map<Hex, Hex[]>();
  for (const n of nodes) for (const p of n.parents) children.set(p, [...(children.get(p) ?? []), n.id]);
  const out = new Set<Hex>();
  const stack = roots.map((r) => r.toLowerCase() as Hex).filter((r) => nodes.some((n) => n.id === r));
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const c of children.get(id) ?? []) stack.push(c);
  }
  return out;
}

export interface SurgeryResult<S> {
  state: S;
  removed: Hex[];
}

/** Remove the closure; pages whose source was removed are skipped; a removed report is regenerated. */
export function surgery<S extends { task: { pages: number[]; skip?: number[] }; step: number; nodes: MemoryNode[]; done: boolean }>(
  st: S,
  roots: Hex[],
): SurgeryResult<S> {
  const kill = descendants(st.nodes, roots);
  const removed = st.nodes.filter((n) => kill.has(n.id));
  const kept = st.nodes.filter((n) => !kill.has(n.id));
  const skip = new Set(st.task.skip ?? []);
  for (const n of removed) {
    const m = n.source?.url.match(/pages\/(\d+)$/);
    if (n.kind === "source" && m) skip.add(Number(m[1]));
  }
  let step = st.step;
  let done = st.done;
  if (removed.some((n) => n.kind === "report")) {
    step = Math.min(step, st.task.pages.length); // regenerate the report from what survived
    done = false;
  }
  return {
    state: { ...st, nodes: kept, step, done, task: { ...st.task, skip: [...skip].sort((a, b) => a - b) } },
    removed: removed.map((n) => n.id),
  };
}

/** Forget (Phase 29): everything first written under memory epoch `mem`, plus descendants. */
export function forgetRoots(nodes: MemoryNode[], mem: bigint): Hex[] {
  return nodes.filter((n) => n.mem === mem.toString()).map((n) => n.id);
}
