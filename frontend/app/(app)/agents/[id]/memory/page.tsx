"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { useAgent } from "@/components/agent/AgentContext";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Graph } from "@/components/memory/Graph";
import { Badge, Btn, Empty, Hash, LoadError, Note, Panel, Skeleton } from "@/components/ui";
import { descendants, forgetRoots, memEpochs } from "@/lib/taint";

type Preview = { kind: "rewind"; source: string } | { kind: "forget"; mem: string } | null;

export default function MemoryPage() {
  const { agent: a, isOwner } = useAgent();
  const { owner } = useOwner();
  const { request } = useApproval();
  const id = a?.agentId;
  const mem = usePoll(() => (id ? api.memory(id) : Promise.resolve(undefined)), 6_000, id);
  const [selected, setSelected] = useState<string>();
  const [preview, setPreview] = useState<Preview>(null);
  const [applying, setApplying] = useState<{ fromCheckpoint?: string; what: string } | null>(null);

  useOnEvent((e) => {
    if (id && e.agentId?.toLowerCase() === id.toLowerCase() && (e.type === "surgery" || e.type === "checkpoint")) {
      mem.refresh();
      if (e.type === "surgery") setApplying(null);
    }
  });

  const nodes = mem.data?.nodes ?? [];
  // the holder has applied it once the checkpoint changes
  useEffect(() => {
    if (applying && mem.data?.checkpointId && applying.fromCheckpoint && mem.data.checkpointId !== applying.fromCheckpoint) setApplying(null);
  }, [applying, mem.data?.checkpointId]);

  const doomed = useMemo(() => {
    if (!preview) return new Set<string>();
    return preview.kind === "rewind" ? descendants(nodes, [preview.source]) : descendants(nodes, forgetRoots(nodes, preview.mem));
  }, [preview, nodes]);
  const node = nodes.find((n) => n.id === selected);
  const epochs = memEpochs(nodes);

  const approve = async () => {
    if (!preview || !owner || !a) return;
    const isRewind = preview.kind === "rewind";
    const r = await request({
      title: isRewind ? "Surgical Rewind" : `Forget memory epoch ${preview.mem}`,
      rows: [
        ["Agent", a.name],
        ["Removes", `${doomed.size} memor${doomed.size === 1 ? "y" : "ies"} (shown in red)`],
        ["Keeps", `${nodes.length - doomed.size}`],
        ...(isRewind ? ([["Also", "The source's page is added to the skip list so the agent never reads it again"]] as [string, string][]) : []),
        ...(!isRewind ? ([["Also", "A new memory key is created and old checkpoint blobs are deleted from every host"]] as [string, string][]) : []),
      ],
      prepare: () =>
        api.prepareAction({
          ownerId: owner.ownerId,
          agentId: a.agentId,
          kind: preview.kind,
          args: isRewind ? { sources: [preview.source] } : { mem: preview.mem },
        }),
      after: "The holder applies it at its next step and posts a SURGERY record with a new checkpoint.",
    });
    if (r) {
      setApplying({ fromCheckpoint: mem.data?.checkpointId, what: isRewind ? "rewind" : "forget" });
      setPreview(null);
      setSelected(undefined);
    }
  };

  if (!a) return <Skeleton h={400} />;
  return (
    <>
      <title>{`Memory · ${a.name} · LAZARUS`}</title>
      {mem.error && !mem.data && <LoadError error={mem.error} retry={mem.refresh} />}
      {mem.data?.error && <Note tone="warn">{mem.data.error}</Note>}

      {mem.data && (
        <div className="row small muted">
          {mem.data.checkpointId && (
            <span className="row">
              Checkpoint <Hash value={mem.data.checkpointId} />
            </span>
          )}
          {mem.data.epoch && <span>holder epoch {mem.data.epoch}</span>}
          {mem.data.memEpoch && <span>memory epoch {mem.data.memEpoch}</span>}
          {mem.data.step !== undefined && <span>step {mem.data.step}</span>}
          {!!mem.data.skip?.length && <Badge tone="signal" plain>skips page {mem.data.skip.join(", ")}</Badge>}
          <span className="dim">Decrypted by the owner node with the memory key sealed to the owner.</span>
        </div>
      )}

      {applying && <Note tone="warn">Waiting for the holder to apply the {applying.what}. This takes one agent step.</Note>}

      {mem.loading && !mem.data ? (
        <Skeleton h={420} />
      ) : nodes.length === 0 ? (
        <Empty title="No memories yet.">The agent writes its first memory after reading its first page.</Empty>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(280px, 1fr)", alignItems: "start" }}>
          <Panel className="flush" title="Provenance">
            <Graph nodes={nodes} selected={selected} doomed={doomed} onSelect={(i) => { setSelected(i); setPreview(null); }} />
          </Panel>

          <div className="stack">
            <Panel title={node ? `${node.kind.charAt(0).toUpperCase()}${node.kind.slice(1)}` : "Select a memory"}>
              {!node ? (
                <p className="small muted">Click a card to see where it came from and what depends on it.</p>
              ) : (
                <div className="stack">
                  <p className="small">{node.preview}</p>
                  <dl className="kv">
                    <dt>Id</dt>
                    <dd>
                      <Hash value={node.id} />
                    </dd>
                    <dt>Step</dt>
                    <dd>{node.step}</dd>
                    <dt>Memory epoch</dt>
                    <dd>{node.mem ?? "—"}</dd>
                    <dt>Derived from</dt>
                    <dd>{node.parents.length ? `${node.parents.length} memor${node.parents.length === 1 ? "y" : "ies"}` : "nothing (read from a page)"}</dd>
                    <dt>Used by</dt>
                    <dd>{descendants(nodes, [node.id]).size - 1}</dd>
                    <dt>Flags</dt>
                    <dd>{node.flags.length ? node.flags.join(", ") : "none"}</dd>
                  </dl>
                  <span className="xs dim">Showing the first 140 characters.</span>
                  {node.kind === "source" && isOwner && (
                    preview?.kind === "rewind" && preview.source === node.id ? (
                      <div className="stack">
                        <Note tone="warn">{doomed.size} memor{doomed.size === 1 ? "y" : "ies"} will be removed. Everything else stays.</Note>
                        <div className="row">
                          <Btn variant="signal" onClick={approve}>Approve rewind</Btn>
                          <Btn variant="ghost" onClick={() => setPreview(null)}>Cancel</Btn>
                        </div>
                      </div>
                    ) : (
                      <Btn onClick={() => setPreview({ kind: "rewind", source: node.id })}>Preview rewind</Btn>
                    )
                  )}
                  {node.kind === "source" && !isOwner && <span className="xs dim">Only this agent's owner can rewind.</span>}
                </div>
              )}
            </Panel>

            {isOwner && epochs.length > 0 && (
              <Panel title="Forget a period">
                <div className="stack">
                  {epochs.map((e) => (
                    <div key={e.mem} className="row-between">
                      <span className="small">
                        Memory epoch <span className="mono">{e.mem}</span> · {e.count} memor{e.count === 1 ? "y" : "ies"}
                      </span>
                      {preview?.kind === "forget" && preview.mem === e.mem ? (
                        <span className="row">
                          <Btn size="sm" variant="signal" onClick={approve}>Approve forget</Btn>
                          <Btn size="sm" variant="ghost" onClick={() => setPreview(null)}>Cancel</Btn>
                        </span>
                      ) : (
                        <Btn size="sm" onClick={() => { setSelected(undefined); setPreview({ kind: "forget", mem: e.mem }); }}>Preview</Btn>
                      )}
                    </div>
                  ))}
                  <p className="xs dim">
                    Forget deletes our hosts' copies of that period and re-keys new checkpoints. It cannot erase a copy someone already made, and the sealed
                    key envelopes stay on chain.
                  </p>
                </div>
              </Panel>
            )}
          </div>
        </div>
      )}
    </>
  );
}
