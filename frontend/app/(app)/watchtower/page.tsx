"use client";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useConfig } from "@/hooks/useConfig";
import { Badge, Empty, LoadError, Skeleton } from "@/components/ui";
import { Chapter, Hero, Sequence } from "@/components/ui/Layout";
import { TxLink } from "@/components/ui/TxLink";
import { LedReadout } from "@/components/ui/Led";
import { batchTone, cap } from "@/lib/status";
import { clock, short } from "@/lib/format";

export default function WatchtowerPage() {
  const cfg = useConfig();
  const ev = usePoll(api.evidence, 10_000);
  const b = usePoll(api.batches, 10_000);
  const agents = usePoll(api.agents, 15_000);

  const roleOf = (addr: unknown) => cfg?.hosts.find((h) => h.evm.toLowerCase() === String(addr).toLowerCase())?.role ?? short(String(addr));
  const nameOf = (id: unknown) => agents.data?.find((a) => a.agentId.toLowerCase() === String(id).toLowerCase())?.name ?? short(String(id));

  const lines = ev.data ?? [];
  const challenges = lines.filter((l) => l.kind === "fraud-challenge");
  const forged = lines.filter((l) => l.kind === "forged-batch");
  const slashes = lines.filter((l) => l.kind === "equivocation-slash");
  const status = (i: number) => b.data?.find((x) => x.index === i)?.status;

  const loading = (ev.loading && !ev.data) || (b.loading && !b.data);
  return (
    <>
      <title>Watchtower · LAZARUS</title>
      <Hero
        title="Watchtower"
        sub="A proven lie costs a bond."
        lede="An independent process re-checks every batch and every heartbeat. When it proves a lie, the chain takes the liar's bond."
        side={
          <div className="readouts">
            <LedReadout text={String(b.data?.length ?? 0)} strip="REPLAYED" status={b.data ? "on" : "off"} width={3} density={3} caption="Batches re-executed" />
            <div className="stack" style={{ gap: 24 }}>
              <LedReadout text={String(challenges.length)} strip="FRAUD" status={ev.data ? "on" : "off"} width={2} />
              <LedReadout text={String(slashes.length)} strip="CLONES" status={ev.data ? "on" : "off"} width={2} />
            </div>
          </div>
        }
      />

      {ev.error && !ev.data && <LoadError error={ev.error} retry={ev.refresh} />}

      <Chapter
        n={1}
        title="Wrong batches"
        tone={challenges.length ? "bad" : undefined}
        intro="The watchtower replays each batch with the chain's own fraud rule. A wrong state root is challenged inside the one-hour window."
      >
        <Sequence
          steps={[
            { name: "Replay", title: "Re-execute", line: "Fetch the batch's inbox range and run the qledger rules locally." },
            { name: "Compare", title: "Roots differ", line: "The posted state root or withdrawals root does not match the replay." },
            { name: "Challenge", title: "Fraud proof", line: "The watcher posts a challenge with its 1,000 QOR bond inside the window." },
            { name: "Slash", title: "Batch rejected", line: "The chain rejects the batch and every batch on it; the submitter's bond is split, half burned." },
          ]}
        />
        {loading ? (
          <Skeleton h={160} />
        ) : challenges.length === 0 ? (
          <Empty title="None proven yet.">Every batch so far re-executed to the posted state root.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th className="num">Batch</th>
                  <th>Forged by</th>
                  <th>Challenge</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {challenges.map((c) => {
                  const i = Number(c.batch);
                  const f = forged.find((x) => Number(x.batchIndex) === i);
                  const s = status(i);
                  return (
                    <tr key={c.txHash}>
                      <td className="mono xs">{clock(c.t)}</td>
                      <td className="num mono">{i}</td>
                      <td>{f ? <TxLink hash={f.txHash} /> : <span className="dim xs">—</span>}</td>
                      <td>
                        <TxLink hash={c.txHash} />
                      </td>
                      <td>{s ? <Badge tone={batchTone(s)}>{cap(s)}</Badge> : <span className="dim xs">unknown</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Chapter>

      <Chapter
        n={2}
        title="Cloned hosts"
        tone={slashes.length ? "bad" : undefined}
        intro="Two different heartbeats signed by one host for the same epoch and sequence prove two processes share one key."
      >
        <Sequence
          steps={[
            { name: "Watch", title: "Every heartbeat", line: "The watcher keeps the last signed heartbeat per host, epoch and sequence." },
            { name: "Conflict", title: "Same seq, new digest", line: "A second heartbeat with the same sequence but different content arrives." },
            { name: "Verify", title: "pqcVerify, twice", line: "LazarusControl checks both ML-DSA-87 signatures against the host's key on chain." },
            { name: "Slash", title: "Bond taken", line: "Half of the host's bond goes to the reporter, half is burned. The host can never hold again." },
          ]}
        />
        {loading ? (
          <Skeleton h={160} />
        ) : slashes.length === 0 ? (
          <Empty title="None caught yet.">No host has signed two conflicting heartbeats.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Agent</th>
                  <th>Host</th>
                  <th className="num">Epoch</th>
                  <th className="num">Seq</th>
                  <th>Slash</th>
                </tr>
              </thead>
              <tbody>
                {slashes.map((s) => (
                  <tr key={s.txHash}>
                    <td className="mono xs">{clock(s.t)}</td>
                    <td>{nameOf(s.agentId)}</td>
                    <td>
                      <Badge tone="bad">{roleOf(s.host)}</Badge>
                    </td>
                    <td className="num mono">{String(s.epoch)}</td>
                    <td className="num mono">{String(s.seq)}</td>
                    <td>
                      <TxLink hash={s.txHash} />
                    </td>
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
