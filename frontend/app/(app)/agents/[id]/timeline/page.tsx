"use client";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useAgent } from "@/components/agent/AgentContext";
import { Badge, Empty, LoadError, Skeleton } from "@/components/ui";
import { Chapter } from "@/components/ui/Layout";
import { BlockLink } from "@/components/ui/TxLink";

const LIMITS = [100, 300, 1000];

export default function TimelinePage() {
  const { agent: a } = useAgent();
  const [limit, setLimit] = useState(100);
  const [showHb, setShowHb] = useState(false);
  const [only, setOnly] = useState<string | null>(null);
  const t = usePoll(() => (a ? api.timeline(a.agentId, limit) : Promise.resolve([])), 5_000, `${a?.agentId}:${limit}`);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of t.data ?? []) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return [...m.entries()].sort();
  }, [t.data]);
  const rows = (t.data ?? []).filter((i) => (only ? i.kind === only : showHb || i.kind !== "HEARTBEAT"));

  if (!a) return <Skeleton h={300} />;
  return (
    <>
      <title>{`Timeline · ${a.name} · LAZARUS`}</title>
      <Chapter
        n={1}
        title="Inbox posts"
        intro="Everything this agent's hosts wrote to lazarus-1, in inbox order. The order is fixed by QoreChain; batches only settle it later."
        rail={
          <>
            <div className="chips" role="group" aria-label="Filter by kind">
              <button type="button" className="chip" aria-pressed={only === null} onClick={() => setOnly(null)}>
                All kinds
              </button>
              {counts.map(([k, c]) => (
                <button key={k} type="button" className="chip" aria-pressed={only === k} onClick={() => setOnly(only === k ? null : k)}>
                  <span className="mono" style={{ fontSize: 12 }}>{k}</span> <span className="dim">{c}</span>
                </button>
              ))}
            </div>
            <label className="row small muted" style={{ marginTop: 16 }}>
              <input type="checkbox" checked={showHb} onChange={(e) => setShowHb(e.target.checked)} /> Show heartbeats
            </label>
            <div className="chips" style={{ marginTop: 4, flexDirection: "row", gap: "4px 16px" }}>
              {LIMITS.map((l) => (
                <button key={l} type="button" className="chip" aria-pressed={limit === l} onClick={() => setLimit(l)}>
                  last {l}
                </button>
              ))}
            </div>
          </>
        }
      >
        {t.error && !t.data && <LoadError error={t.error} retry={t.refresh} />}
        {t.loading && !t.data ? (
          <Skeleton h={300} />
        ) : rows.length === 0 ? (
          <Empty title="Nothing to show.">{showHb || only ? "No posts match this filter." : "Only heartbeats so far. Turn on “Show heartbeats”."}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">Seq</th>
                  <th className="num">Block</th>
                  <th>Kind</th>
                  <th>By</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.seq}>
                    <td className="num mono">{i.seq}</td>
                    <td className="num">
                      <BlockLink height={i.height} />
                    </td>
                    <td>
                      <Badge plain tone={i.kind === "RESURRECTION" ? "ok" : i.kind === "SURGERY" || i.kind === "OWNER_ACTION" ? "signal" : i.kind === "TAKEOVER_REQUEST" ? "warn" : "muted"}>
                        {i.kind}
                      </Badge>
                    </td>
                    <td className="mono small">{i.posterRole}</td>
                    <td className="small muted">{i.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Chapter>
    </>
  );
}
