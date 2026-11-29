"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AgentDetail } from "@/lib/types";
import { usePoll } from "@/hooks/usePoll";
import { useEvents, useOnEvent } from "@/hooks/useEvents";
import { useQueryParam } from "@/hooks/useQuery";
import { Btn, Empty, LoadError, Note, Skeleton } from "@/components/ui";
import { Chapter, Facts, Hero } from "@/components/ui/Layout";
import { TxLink } from "@/components/ui/TxLink";
import { HostStrip, Heartbeat, LeaseBar } from "@/components/agent/parts";
import { EventFeed } from "@/components/feed/EventFeed";
import { blocksLeft, median, num, qor, seconds } from "@/lib/format";
import { LedReadout } from "@/components/ui/Led";

type Kill =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "waiting"; role: string; t0: number; epoch0: bigint }
  | { phase: "back"; role: string; newHolder: string; secs: number; tx?: string }
  | { phase: "error"; message: string };

export default function LivePage() {
  const wanted = useQueryParam("agent");
  const list = usePoll(api.agents, 5_000);
  const agentId = useMemo(() => {
    const a = list.data ?? [];
    return (wanted && a.find((x) => x.agentId === wanted)?.agentId) || a.at(-1)?.agentId;
  }, [list.data, wanted]);
  const detail = usePoll(() => (agentId ? api.agent(agentId) : Promise.resolve(undefined)), 3_000, agentId);
  const metrics = usePoll(api.metrics, 10_000);
  const { events } = useEvents(agentId);

  const [kill, setKill] = useState<Kill>({ phase: "idle" });
  const [now, setNow] = useState(Date.now());
  const killRef = useRef<HTMLButtonElement>(null);
  const focusKill = useQueryParam("kill");
  useEffect(() => {
    if (focusKill) killRef.current?.focus();
  }, [focusKill, detail.data]);

  // live counter while waiting
  useEffect(() => {
    if (kill.phase !== "waiting") return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [kill.phase]);

  // refresh immediately on the events that change the stage
  useOnEvent((e) => {
    if (!agentId || e.agentId?.toLowerCase() !== agentId.toLowerCase()) return;
    if (["resurrected", "lease-expired", "takeover-requested", "owner-action"].includes(e.type)) detail.refresh();
  });

  // detect the comeback: epoch moved past the one we killed, and the new holder is heartbeating
  const a = detail.data;
  useEffect(() => {
    if (kill.phase !== "waiting" || !a) return;
    if (BigInt(a.epoch) > kill.epoch0 && a.alive) {
      const last = a.resurrections.at(-1);
      setKill({ phase: "back", role: kill.role, newHolder: a.holderRole, secs: (Date.now() - kill.t0) / 1000, tx: last?.takeoverTx });
    }
  }, [a, kill]);

  const stop = async () => {
    if (!a) return;
    setKill({ phase: "sending" });
    try {
      const r = await api.kill(a.agentId);
      setKill({ phase: "waiting", role: r.killed, t0: Date.now(), epoch0: BigInt(a.epoch) });
    } catch (e) {
      setKill({ phase: "error", message: e instanceof ApiError ? e.message : String(e) });
    }
  };

  const timing = (metrics.data?.timing ?? []).filter((t) => !agentId || t.agentId === agentId).map((t) => t.tResumeSec);
  const med = median(timing);

  if (list.error && !list.data) return <LoadError error={list.error} retry={list.refresh} />;

  const left = a ? blocksLeft(a.leaseUntil, a.tip) : 0;
  const low = a ? left <= Math.ceil(Number(a.leaseBlocks) / 4) : false;
  const ledStatus = !a || a.paused || !a.alive ? "off" : low ? "blink" : "on";
  const nextBackup = a?.hosts.filter((h) => h.state !== "HOLDER" && !h.slashed && h.state !== "DOWN").sort((x, y) => x.rank - y.rank)[0];

  return (
    <>
      <title>Live · LAZARUS</title>
      <Hero
        title={a ? a.name : "Live"}
        sub="Stop its host and watch it come back."
        lede={
          a ? (
            <>
              Running on <b style={{ color: "var(--text)", fontWeight: 500 }}>{a.holderRole}</b> in epoch {a.epoch}. Stop that host: the others confirm it is
              gone, rebuild the wallet key from sealed shares and resume the work from the last checkpoint.
            </>
          ) : (
            "One agent, five hosts. Stop the one it runs on and the others bring it back, with every step recorded on chain."
          )
        }
        actions={
          a && (
            <>
              <Btn
                ref={killRef}
                variant="signal"
                size="big"
                onClick={stop}
                busy={kill.phase === "sending"}
                disabled={a.paused || !a.alive || kill.phase === "waiting"}
              >
                Stop {a.holderRole}
              </Btn>
              <span className="hint">
                {a.paused
                  ? "Paused agents hold no lease."
                  : !a.alive
                    ? "The lease has already expired. Backups are checking."
                    : "Ends the host process. It restarts later as a backup."}
              </span>
            </>
          )
        }
        side={
          a ? (
            <div className="readouts">
              <LedReadout
                text={a.holderRole.replace(/^HOST_/, "")}
                strip="HOLDER"
                status={ledStatus}
                density={3}
                caption={<>Running on <b>{a.holderRole}</b></>}
                ariaLabel={`Running on ${a.holderRole}`}
              />
              <div className="stack" style={{ gap: 24 }}>
                <LedReadout text={a.epoch} strip="EPOCH" status={ledStatus} width={2} />
                <LedReadout
                  text={a.paused ? "0" : String(Math.max(0, left))}
                  strip="LEASE"
                  status={ledStatus}
                  width={2}
                  ariaLabel={`${Math.max(0, left)} blocks left`}
                />
              </div>
            </div>
          ) : undefined
        }
      >
        {a && kill.phase === "waiting" && (
          <div className="row" style={{ marginTop: 32, gap: 24, alignItems: "center" }}>
            <LedReadout text={((now - kill.t0) / 1000).toFixed(1)} strip="SECONDS DOWN" status="blink" width={5} ariaLabel="Seconds since the host stopped" />
            <p className="muted" style={{ maxWidth: 320 }}>
              {kill.role} is down. {events.find((e) => e.type !== "heartbeat")?.say ?? "Waiting for the lease to expire."}
            </p>
          </div>
        )}
        {a && kill.phase === "back" && (
          <div style={{ marginTop: 32, maxWidth: 520 }}>
            <Note tone="ok">
              <div className="stack" style={{ gap: 4 }}>
                <span>
                  Back on <b>{kill.newHolder}</b> after {seconds(kill.secs)} (measured in this browser).
                </span>
                {kill.tx && (
                  <span className="row xs">
                    Takeover <TxLink hash={kill.tx} />
                  </span>
                )}
              </div>
            </Note>
          </div>
        )}
        {kill.phase === "error" && (
          <div style={{ marginTop: 32, maxWidth: 520 }}>
            <Note tone="bad">{kill.message}</Note>
          </div>
        )}
      </Hero>

      {list.loading && !list.data ? (
        <Skeleton h={320} />
      ) : !agentId ? (
        <Empty title="No agent yet." action={<Link className="btn primary" href="/agents/new">Create an agent</Link>}>
          Create one to start. It needs an owner passkey on this device.
        </Empty>
      ) : !a ? (
        <Skeleton h={320} />
      ) : (
        <>
          <Chapter
            n={1}
            title="The lease"
            intro={`The holder renews it with a signed heartbeat. Without one it ends after ${a.leaseBlocks} blocks; each backup then waits ${a.graceBlocks} blocks per rank before asking to take over.`}
            rail={
              <div className="row" style={{ marginTop: 8 }}>
                <Heartbeat agentId={a.agentId} alive={a.alive} />
                <span className="small muted">{a.paused ? "Paused: no heartbeats" : a.alive ? "Heartbeating" : "No heartbeat"}</span>
              </div>
            }
          >
            <LeaseBar agent={a} />
            <Facts
              items={[
                ["Last heartbeat", a.lastHeartbeat ? <span className="mono">seq {a.lastHeartbeat.seq}</span> : "—"],
                ["At block", a.lastHeartbeat ? <span className="mono">{num(a.lastHeartbeat.height)}</span> : "—"],
                ["Next to ask", nextBackup ? nextBackup.role : "—"],
                ["Wallet", qor(a.walletBalance)],
                ["Task step", `${a.step}${a.done ? " · done" : ""}`],
              ]}
            />
            <div>
              <Link className="btn ghost" href={`/agents/${a.agentId}`}>Open the agent</Link>
            </div>
          </Chapter>

          <Chapter n={2} title="Hosts" intro="Five independent processes with five keys. Any three of the other four can approve a takeover; rank decides who asks first.">
            <HostStrip agent={a} />
          </Chapter>

          <Chapter
            n={3}
            title="Recoveries"
            intro="Each takeover is a transaction on LazarusControl. The time runs from the stop button to the new holder taking over, measured in this browser."
          >
            <div className="row" style={{ gap: 48, alignItems: "flex-end" }}>
              <LedReadout
                text={med === undefined ? "0.0" : med.toFixed(1)}
                strip="MEDIAN S"
                status={med === undefined ? "off" : "on"}
                width={4}
                caption={timing.length ? `Median of ${timing.length} measured run${timing.length === 1 ? "" : "s"}` : "No measured runs yet"}
                ariaLabel={`Median recovery ${seconds(med)}`}
              />
              <Facts items={[["Takeovers on chain", a.resurrections.length], ["Current epoch", a.epoch]]} />
            </div>
            {a.resurrections.length === 0 ? (
              <p className="small muted">No takeover yet for this agent. Use the stop button above.</p>
            ) : (
              <ul className="feed">
                {a.resurrections.slice(-5).reverse().map((r) => (
                  <li key={r.takeoverTx} style={{ gridTemplateColumns: "90px 1fr auto" }}>
                    <span className="mono xs dim">epoch {r.newEpoch}</span>
                    <span className="say">
                      {r.oldHost} → {r.newHost} <span className="dim small">at block {num(r.height)}</span>
                    </span>
                    <TxLink hash={r.takeoverTx} />
                  </li>
                ))}
              </ul>
            )}
          </Chapter>

          <Chapter n={4} title="Live events" intro="Read from the event stream as they happen, newest first. Heartbeats are left out.">
            <EventFeed events={events} limit={25} hideHeartbeats />
          </Chapter>
        </>
      )}
    </>
  );
}
