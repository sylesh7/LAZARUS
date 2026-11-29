"use client";
import Link from "next/link";
import { useAgent } from "@/components/agent/AgentContext";
import { Note, Skeleton } from "@/components/ui";
import { Chapter, Facts } from "@/components/ui/Layout";
import { BlockLink, TxLink } from "@/components/ui/TxLink";
import { HostTable } from "@/components/agent/HostTable";
import { HostStrip, LeaseBar } from "@/components/agent/parts";
import { blocksLeft, num, qor } from "@/lib/format";
import { OwnerControls } from "@/components/agent/OwnerControls";

export default function AgentOverview() {
  const { agent: a } = useAgent();
  if (!a) return <Skeleton h={400} />;
  const left = blocksLeft(a.leaseUntil, a.tip);

  return (
    <>
      <title>{`${a.name} · LAZARUS`}</title>

      {a.suspicious.length > 0 && (
        <Chapter
          n={0}
          tone="warn"
          title="Suspicious source in memory"
          intro="The agent flagged this text as an instruction it should not follow. Surgical Rewind removes it and everything derived from it."
          rail={
            <div style={{ marginTop: 8 }}>
              <Link className="btn ghost" href={`/agents/${a.agentId}/memory`}>Review in Memory</Link>
            </div>
          }
        >
          {a.suspicious.map((s) => (
            <blockquote key={s.nodeId} className="quote">
              “{s.preview}”
            </blockquote>
          ))}
        </Chapter>
      )}

      <Chapter n={1} title="State" intro="Read from LazarusControl and the lazarus-1 inbox every few seconds.">
        <Facts
          items={[
            ["Holder", <span key="h" className="mono">{a.holderRole}</span>],
            ["Epoch", a.epoch],
            ["Lease", a.paused ? "Paused" : left >= 0 ? `${left} of ${a.leaseBlocks} blocks` : "Expired"],
            ["Wallet", qor(a.walletBalance)],
            ["Task step", `${a.step}${a.done ? " · report written" : ""}`],
            ["Quorum", `${a.threshold} of ${a.hosts.length}`],
          ]}
        />
        {a.paused && <Note>Paused: no heartbeats are posted and nothing is spent until the owner resumes it.</Note>}
      </Chapter>

      <Chapter n={2} title="Lease and checkpoints" intro={`One LED per block of the ${a.leaseBlocks}-block lease. Each heartbeat refills it; every third one carries an encrypted checkpoint.`}>
        <LeaseBar agent={a} />
        <dl className="kv">
          <dt>Last heartbeat</dt>
          <dd>
            {a.lastHeartbeat ? (
              <>
                seq <span className="mono">{a.lastHeartbeat.seq}</span> by <span className="mono">{a.lastHeartbeat.host}</span> at block{" "}
                <BlockLink height={a.lastHeartbeat.height} />
              </>
            ) : (
              "none in this epoch yet"
            )}
          </dd>
          <dt>Last checkpoint</dt>
          <dd>
            {a.lastCheckpoint ? (
              <>
                step {a.lastCheckpoint.step}, seq <span className="mono">{a.lastCheckpoint.seq}</span> at block <BlockLink height={a.lastCheckpoint.height} />
              </>
            ) : (
              "none yet"
            )}
          </dd>
          <dt>Grace per rank</dt>
          <dd>{a.graceBlocks} blocks</dd>
          <dt>Chain height</dt>
          <dd className="mono">{num(a.tip)}</dd>
          <dt>Agent wallet</dt>
          <dd className="mono xs">{a.wallet}</dd>
        </dl>
      </Chapter>

      <Chapter n={3} title="Hosts" intro="Bonds are slashable: a host that signs two different heartbeats for the same sequence loses its bond.">
        <HostStrip agent={a} />
        <HostTable agent={a} />
      </Chapter>

      <Chapter n={4} title="Takeovers" intro="Every epoch change is a recordTakeover call on LazarusControl, approved by three host signatures.">
        {a.resurrections.length === 0 ? (
          <div className="empty">
            <h3>No takeover yet</h3>
            <p className="small">Stop the holder on the Live page to see one.</p>
            <Link className="btn ghost" href={`/live?agent=${a.agentId}`}>Open Live</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">Epoch</th>
                  <th>From → to</th>
                  <th className="num">Block</th>
                  <th>Tx</th>
                </tr>
              </thead>
              <tbody>
                {[...a.resurrections].reverse().map((r) => (
                  <tr key={r.takeoverTx}>
                    <td className="num mono">{r.newEpoch}</td>
                    <td className="mono small">
                      {r.oldHost} → {r.newHost}
                    </td>
                    <td className="num">
                      <BlockLink height={r.height} />
                    </td>
                    <td>
                      <TxLink hash={r.takeoverTx} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Chapter>

      <Chapter n={5} title="Owner controls" intro="Each action is signed twice: Touch ID, then the owner's ML-DSA-87 key, which never leaves this browser.">
        <OwnerControls agent={a} />
      </Chapter>
    </>
  );
}
