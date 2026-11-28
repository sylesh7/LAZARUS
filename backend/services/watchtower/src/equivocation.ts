import type { Address, Hex } from "viem";
import type { UnifiedAccount } from "@qorechain/sdk";
import { InboxFeed } from "@lazarus/core/feed";
import { domain, read, write } from "@lazarus/core/control";
import { dHb } from "@lazarus/core/codec";
import { verifyByChainKey } from "@lazarus/core/pq";
import { evidence, type Logger } from "@lazarus/core/log";

/**
 * Two DIFFERENT heartbeats signed by one host for the same (agent, epoch, seq)
 * are proof of a clone: one host identity in two processes with diverging
 * state. `reportEquivocation` re-verifies both signatures on chain with
 * `pqcVerify` against the host's registered ML-DSA-87 key and slashes its bond.
 *
 * D18: the doc's listing walks only the entries `feed.sync()` returns, which is
 * the NEW ones. `InboxFeed` is persisted, so after any restart `fresh` is empty
 * and `seen` never refills — a pair already on chain is invisible, and a pair
 * straddling the restart is worse: the first half is forgotten, the second is
 * filed as a first sighting and nothing is ever reported. We walk
 * `feed.entries` (the whole feed) instead and remember which sequences have
 * been checked, so a cold start sweeps the history exactly once and later
 * rounds stay as cheap as the doc intended. ML-DSA verification is the
 * expensive part, so `checked` is what keeps it off the hot path.
 */
export function startEquivocationWatch(me: UnifiedAccount, log: Logger): void {
  const feed = new InboxFeed(undefined, "watchtower");
  const seen = new Map<string, { digest: Hex; body: any }>(); // key: agent|host|epoch|seq
  const reported = new Set<string>();
  const checked = new Set<string>();

  const loop = async () => {
    for (;;) {
      try {
        await feed.sync();
        for (const e of feed.entries) {
          if (e.post?.kind !== "HEARTBEAT") continue;
          const sk = String(e.seq);
          if (checked.has(sk)) continue;
          const b = e.post.body;
          const D = domain();
          const digest = dHb(D, {
            agentId: b.agentId,
            epoch: b.epoch,
            seq: b.seq,
            host: b.host,
            leaseUntil: b.leaseUntil,
            checkpoint: b.checkpoint,
          });
          // A forged post proves nothing: anyone can put bytes in the inbox, so
          // only a signature that verifies against the host's ON-CHAIN key
          // counts as evidence. This also means we never report a host for
          // someone else's impersonation of it.
          if (!(await verifyByChainKey(b.host, digest, b.sig).catch(() => false))) {
            checked.add(sk);
            continue;
          }
          checked.add(sk);
          const key = `${b.agentId}|${b.host}|${b.epoch}|${b.seq}`;
          const prev = seen.get(key);
          if (!prev) {
            seen.set(key, { digest, body: b });
            continue;
          }
          if (prev.digest === digest || reported.has(key)) continue;
          if (await read<boolean>("slashed", [b.agentId, b.host])) continue;
          reported.add(key);
          const hb = (x: any) => ({
            epoch: x.epoch,
            seq: x.seq,
            host: x.host as Address,
            leaseUntil: x.leaseUntil,
            checkpoint: x.checkpoint as Hex,
          });
          try {
            const rc = await write(me, "reportEquivocation", [b.agentId, hb(prev.body), prev.body.sig, hb(b), b.sig], "report-equivocation");
            evidence("equivocation-slash", rc.transactionHash, {
              agentId: b.agentId,
              host: b.host,
              epoch: b.epoch.toString(),
              seq: b.seq.toString(),
              checkpointA: prev.body.checkpoint,
              checkpointB: b.checkpoint,
            });
            log("equivocation-reported", { agentId: b.agentId, host: b.host, epoch: b.epoch, seq: b.seq, tx: rc.transactionHash });
          } catch (err: any) {
            reported.delete(key);
            log("report-error", { key, error: String(err?.shortMessage ?? err?.message ?? err) });
          }
        }
      } catch (err: any) {
        log("equivocation-loop-error", { error: String(err?.message ?? err) });
      }
      await new Promise((r) => setTimeout(r, Number(process.env.LZ_EQUIV_MS ?? 3_000)));
    }
  };
  void loop();
}
