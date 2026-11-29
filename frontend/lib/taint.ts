import type { MemoryNodeView } from "./types";

/** Every node reachable from `roots` by following child edges (roots included). */
export function descendants(nodes: MemoryNodeView[], roots: string[]): Set<string> {
  const children = new Map<string, string[]>();
  for (const n of nodes) for (const p of n.parents) children.set(p, [...(children.get(p) ?? []), n.id]);
  const known = new Set(nodes.map((n) => n.id));
  const out = new Set<string>();
  const stack = roots.map((r) => r.toLowerCase()).filter((r) => known.has(r));
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const c of children.get(id) ?? []) stack.push(c);
  }
  return out;
}

/** Forget: nodes first written under memory epoch `mem`. */
export function forgetRoots(nodes: MemoryNodeView[], mem: string): string[] {
  return nodes.filter((n) => n.mem === mem).map((n) => n.id);
}

export function memEpochs(nodes: MemoryNodeView[]): { mem: string; count: number }[] {
  const m = new Map<string, number>();
  for (const n of nodes) if (n.mem !== undefined) m.set(n.mem, (m.get(n.mem) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([mem, count]) => ({ mem, count }));
}

