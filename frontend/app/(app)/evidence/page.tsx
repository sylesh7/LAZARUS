"use client";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { Btn, Empty, Hash, LoadError, Skeleton } from "@/components/ui";
import { Chapter, Hero } from "@/components/ui/Layout";
import { LedReadout } from "@/components/ui/Led";
import { short } from "@/lib/format";

export default function EvidencePage() {
  const ev = usePoll(api.evidence, 15_000);
  const [kind, setKind] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const lines = useMemo(() => [...(ev.data ?? [])].reverse(), [ev.data]);
  const kinds = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of lines) m.set(l.kind, (m.get(l.kind) ?? 0) + 1);
    return [...m.entries()].sort();
  }, [lines]);
  const shown = lines.filter((l) => (!kind || l.kind === kind) && (!q || JSON.stringify(l).toLowerCase().includes(q.toLowerCase())));

  const save = () => {
    const url = URL.createObjectURL(new Blob([lines.map((l) => JSON.stringify(l)).join("\n") + "\n"], { type: "application/x-ndjson" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "evidence.ndjson" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <title>Evidence · LAZARUS</title>
      <Hero
        title="Evidence"
        sub="Every transaction behind every claim."
        lede="Every transaction the system sent, by kind. Each one opens on the QoreChain explorer, and the whole list downloads as one file."
        actions={
          <Btn variant="primary" onClick={save} disabled={!lines.length}>
            Download evidence.ndjson
          </Btn>
        }
        side={
          <div className="readouts">
            <LedReadout
              text={String(lines.length)}
              strip="TRANSACTIONS"
              status={ev.data ? "on" : "off"}
              width={3}
              density={3}
              caption={ev.data ? `${kinds.length} kinds, newest first` : "Waiting for the API"}
            />
          </div>
        }
      />

      {ev.error && !ev.data && <LoadError error={ev.error} retry={ev.refresh} />}

      <Chapter
        n={1}
        title="Transactions"
        intro="Filter by kind or search any field: an agent id, a batch number, a host."
        rail={
          <>
            <input className="input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search evidence" style={{ marginTop: 8 }} />
            <div className="chips" role="group" aria-label="Filter by kind">
              <button type="button" className="chip" aria-pressed={kind === null} onClick={() => setKind(null)}>
                All kinds <span className="dim">{lines.length}</span>
              </button>
              {kinds.map(([k, c]) => (
                <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
                  <span className="mono" style={{ fontSize: 12 }}>{k}</span> <span className="dim">{c}</span>
                </button>
              ))}
            </div>
          </>
        }
      >
        {ev.loading && !ev.data ? (
          <Skeleton h={300} />
        ) : shown.length === 0 ? (
          <Empty title="No evidence yet.">{lines.length ? "Nothing matches this filter." : "Transactions appear here as the backend sends them."}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Kind</th>
                  <th>Transaction</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => {
                  const { t, kind: k, txHash, url, ...rest } = l;
                  const details = Object.entries(rest);
                  return (
                    <tr key={`${txHash}-${k}-${t}`}>
                      <td className="mono xs" style={{ whiteSpace: "nowrap" }}>{new Date(t).toLocaleTimeString("en-GB", { hour12: false })}</td>
                      <td className="mono small">{k}</td>
                      <td>
                        <Hash value={txHash} href={url} />
                      </td>
                      <td className="xs">
                        {details.length === 0 ? (
                          <span className="dim">—</span>
                        ) : (
                          <span className="details">
                            {details.map(([dk, dv]) => {
                              const v = String(dv);
                              return (
                                <span key={dk}>
                                  <span className="dim">{dk}</span> <span className="mono">{/^0x[0-9a-f]{20,}$/i.test(v) ? short(v) : v}</span>
                                </span>
                              );
                            })}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Chapter>
    </>
  );
}
