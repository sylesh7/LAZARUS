"use client";
import { useLayoutEffect, useRef, useState } from "react";
import type { MemoryNodeView } from "@/lib/types";
import { Badge } from "@/components/ui";

type Edge = { from: string; to: string; d: string };

export function Graph(props: { nodes: MemoryNodeView[]; selected?: string; doomed: Set<string>; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const [edges, setEdges] = useState<Edge[]>([]);

  const cols: [string, MemoryNodeView[]][] = [
    ["Sources", props.nodes.filter((n) => n.kind === "source")],
    ["Summaries", props.nodes.filter((n) => n.kind === "summary" || n.kind === "note")],
    ["Report", props.nodes.filter((n) => n.kind === "report")],
  ];

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const b = el.getBoundingClientRect();
      const out: Edge[] = [];
      for (const n of props.nodes) {
        const to = refs.current.get(n.id);
        if (!to) continue;
        const t = to.getBoundingClientRect();
        for (const p of n.parents) {
          const from = refs.current.get(p);
          if (!from) continue;
          const f = from.getBoundingClientRect();
          const x1 = f.right - b.left, y1 = f.top + f.height / 2 - b.top;
          const x2 = t.left - b.left, y2 = t.top + t.height / 2 - b.top;
          const mx = (x1 + x2) / 2;
          out.push({ from: p, to: n.id, d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}` });
        }
      }
      setEdges(out);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [props.nodes]);

  return (
    <div className="graph" ref={box}>
      <svg aria-hidden>
        {edges.map((e) => {
          const red = props.doomed.has(e.from) && props.doomed.has(e.to);
          return <path key={`${e.from}-${e.to}`} d={e.d} fill="none" stroke={red ? "var(--bad)" : "var(--line-strong)"} strokeWidth={red ? 1.5 : 1} />;
        })}
      </svg>
      {cols.map(([title, list]) => (
        <div className="col" key={title}>
          <span className="label">
            {title} · {list.length}
          </span>
          {list.length === 0 && <span className="xs dim">none</span>}
          {list
            .sort((a, b) => a.step - b.step)
            .map((n) => (
              <button
                key={n.id}
                type="button"
                className="node"
                ref={(el) => {
                  if (el) refs.current.set(n.id, el);
                  else refs.current.delete(n.id);
                }}
                aria-pressed={props.selected === n.id}
                data-flag={n.flags.includes("suspicious") ? "suspicious" : undefined}
                data-doomed={props.doomed.has(n.id) || undefined}
                onClick={() => props.onSelect(n.id)}
              >
                <span className="row-between">
                  <span className="mono dim">step {n.step}</span>
                  <span className="row" style={{ gap: 4 }}>
                    {n.mem !== undefined && <span className="mono dim">m{n.mem}</span>}
                    {n.flags.map((f) => (
                      <Badge key={f} tone={f === "suspicious" ? "warn" : "muted"}>
                        {f}
                      </Badge>
                    ))}
                  </span>
                </span>
                <span className="preview">{n.preview}</span>
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
