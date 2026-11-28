import { keccak256, toBytes, type Hex } from "viem";

export type NodeKind = "source" | "summary" | "report" | "note";

export interface MemoryNode {
  id: Hex;
  kind: NodeKind;
  parents: Hex[]; // provenance: every input that produced this node
  content: string;
  source?: { url: string; sha256: Hex };
  step: number;
  epoch: string; // decimal, the host epoch that wrote it
  mem?: string; // decimal, the memory epoch whose key sealed it first (Forget, Phase 29)
  model?: string;
  flags?: string[]; // e.g. ["suspicious"]
}

const canonical = (n: Omit<MemoryNode, "id">) =>
  JSON.stringify({ kind: n.kind, parents: [...n.parents].sort(), content: n.content, source: n.source ?? null, step: n.step, epoch: n.epoch, mem: n.mem ?? null, model: n.model ?? null });

export function makeNode(n: Omit<MemoryNode, "id">): MemoryNode {
  return { ...n, id: keccak256(toBytes(canonical(n))) };
}

export class MemoryGraph {
  readonly nodes = new Map<Hex, MemoryNode>();

  static from(list: MemoryNode[]): MemoryGraph {
    const g = new MemoryGraph();
    for (const n of list) g.add(n);
    return g;
  }

  add(n: MemoryNode): void {
    for (const p of n.parents) if (!this.nodes.has(p)) throw new Error(`parent ${p} missing`);
    this.nodes.set(n.id, n);
  }

  list(): MemoryNode[] {
    return [...this.nodes.values()].sort((a, b) => a.step - b.step || a.id.localeCompare(b.id));
  }

  /** Binary keccak Merkle root over sorted node ids (0x00…00 when empty). */
  root(): Hex {
    let level = [...this.nodes.keys()].sort();
    if (level.length === 0) return ("0x" + "00".repeat(32)) as Hex;
    while (level.length > 1) {
      const next: Hex[] = [];
      for (let i = 0; i < level.length; i += 2) {
        next.push(i + 1 < level.length ? keccak256(`0x${level[i].slice(2)}${level[i + 1].slice(2)}`) : level[i]);
      }
      level = next as any;
    }
    return level[0] as Hex;
  }
}
