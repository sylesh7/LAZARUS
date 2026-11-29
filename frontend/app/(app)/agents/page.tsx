"use client";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOwner } from "@/hooks/useOwner";
import { Badge, Empty, LoadError, Skeleton } from "@/components/ui";
import { Chapter, Hero, Sequence } from "@/components/ui/Layout";
import { LedReadout } from "@/components/ui/Led";
import { LeaseBar, StatusBadge } from "@/components/agent/parts";
import { qor } from "@/lib/format";

export default function AgentsPage() {
  const { owner } = useOwner();
  const { data, error, loading, refresh } = usePoll(api.agents, 5_000);
  const list = data ? [...data].reverse() : [];
  const alive = list.filter((a) => a.alive).length;
  const takeovers = list.reduce((n, a) => n + a.resurrections.length, 0);
  const demo = list.find((a) => a.profile === "demo") ?? list[0];

  return (
    <>
      <title>Agents · LAZARUS</title>
      <Hero
        title="Agents"
        sub="One holder, four backups each."
        lede="Each agent runs on one host at a time. The other four hold sealed shares of its wallet key and take over when the holder stops renewing its lease."
        actions={
          owner ? (
            <Link className="btn primary" href="/agents/new">New agent</Link>
          ) : (
            <>
              <Link className="btn primary" href="/owner">Set up owner</Link>
              <span className="hint">Creating an agent needs an owner passkey on this device.</span>
            </>
          )
        }
        side={
          <div className="readouts">
            <LedReadout
              text={String(list.length)}
              strip="AGENTS"
              status={data ? "on" : "off"}
              width={2}
              caption={data ? `${alive} alive · ${takeovers} takeover${takeovers === 1 ? "" : "s"} on chain` : "Waiting for the API"}
            />
          </div>
        }
      />

      {error && !data && <LoadError error={error} retry={refresh} />}
      {loading && !data ? (
        <Skeleton h={260} />
      ) : data && data.length === 0 ? (
        <Empty title="No agent yet." action={owner ? <Link className="btn primary" href="/agents/new">New agent</Link> : undefined}>
          Agents you create appear here with their live state.
        </Empty>
      ) : (
        <div className="agent-rows">
          {list.map((a) => {
            const mine = owner && owner.ownerKeyHash.toLowerCase() === a.ownerKeyHash.toLowerCase();
            return (
              <Link key={a.agentId} href={`/agents/${a.agentId}`} className="agent-row">
                <LedReadout
                  text={a.holderRole.replace(/^HOST_/, "")}
                  strip={a.holderRole}
                  status={a.paused || !a.alive ? "off" : "on"}
                  density={1}
                  ariaLabel={`Holder ${a.holderRole}`}
                />
                <div>
                  <h3 className="agent-name">{a.name}</h3>
                  <div className="agent-meta">
                    <StatusBadge agent={a} />
                    <span>
                      Epoch <b style={{ color: "var(--text)", fontWeight: 500 }}>{a.epoch}</b>
                    </span>
                    <span>{a.profile} profile</span>
                    <span>
                      Step {a.step}
                      {a.done ? " · done" : ""}
                    </span>
                    <span>{qor(a.walletBalance)}</span>
                    {mine ? <Badge tone="signal" plain>Yours</Badge> : <span className="dim">Other owner</span>}
                  </div>
                </div>
                <div className="agent-lease">
                  <LeaseBar agent={a} />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {demo && (
        <Chapter
          n={1}
          title="When a holder stops"
          intro={`For ${demo.name} (${demo.profile} profile) the lease is ${demo.leaseBlocks} blocks and each backup waits ${demo.graceBlocks} more blocks per rank before it asks.`}
        >
          <Sequence
            steps={[
              { name: "Heartbeat", title: "The holder renews", line: `A signed heartbeat on lazarus-1 extends the lease to ${demo.leaseBlocks} blocks from inclusion.` },
              { name: "Silence", title: "The lease runs out", line: "No heartbeat lands before leaseUntil. A late heartbeat never revives it." },
              { name: "Quorum", title: "Three hosts approve", line: "The rank-1 backup asks; three others sign ML-DSA-87 approvals and release their shares." },
              { name: "Resurrection", title: "A new epoch", line: "LazarusControl records the takeover; the new holder moves the funds and resumes from the last checkpoint." },
            ]}
          />
        </Chapter>
      )}
    </>
  );
}
