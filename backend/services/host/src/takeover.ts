import { existsSync, readFileSync, unlinkSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import type { Address, Hex } from "viem";
import type { SealKeyPair } from "@qorechain/qoreseal";
import { evmToQor, type UnifiedAccount } from "@qorechain/sdk";
import { postRollupDataMsg } from "@qorechain/rdk";
import { ROLLUP_ID, readJson, stateDir, writeJson } from "@lazarus/core/env";
import { dAp, dRc, encodePost } from "@lazarus/core/codec";
import { domain, write } from "@lazarus/core/control";
import { mayRequest } from "@lazarus/core/lease";
import type { AgentObservation } from "@lazarus/core/observe";
import type { InboxFeed, FeedEntry } from "@lazarus/core/feed";
import type { Mirror } from "@lazarus/core/mirror";
import { evidence, type Logger } from "@lazarus/core/log";
import { signDigest, verifyByChainKey } from "@lazarus/core/pq";
import { kemKeyOf, openShare, sealShare } from "@lazarus/core/seal";
import { newWalletSeed, rebuildSeed, splitSeed, THRESHOLD } from "@lazarus/core/shards";
import { L2Key, postBytes } from "@lazarus/core/wallet";
import { sendNative, gasFor, type Msg } from "@lazarus/core/native";
import { expectedCheckpoint, openSeedFromSelf, sealSeedToSelf } from "@lazarus/core/vault";
import { bytes, isZeroHex, wipe } from "@lazarus/core/bytes";

export interface TakeoverDeps {
  agentId: Hex;
  me: UnifiedAccount;
  role: string;
  feed: InboxFeed;
  mirror: Mirror;
  sealKeys: SealKeyPair;
  log: Logger;
}

interface TState {
  approved?: { epoch: bigint; candidate: Address; height: bigint };
  handled: string[]; // request seqs already answered (or rejected)
  attempt?: { epoch: bigint; newWallet: Hex; checkpoint: Hex; requestedAt: bigint; requestTx: string };
}

const lc = (a: string) => a.toLowerCase() as Address;

/**
 * Whether a takeover attempt requested at block `height` can still be completed
 * at `tip`. The candidate abandons its own attempt on exactly this deadline, so
 * an approver must not pay for one that is already past it. See D22.
 */
export const attemptLive = (tip: bigint, height: bigint, timeout: bigint): boolean => tip - height <= timeout;

export class Takeover {
  private readonly file: string;
  private st: TState;
  private busy = false;

  constructor(readonly d: TakeoverDeps, readonly seedFile: (epoch: bigint) => string) {
    this.file = join(stateDir(`host-${d.role}`), `takeover-${d.agentId}.json`);
    this.st = readJson<TState>(this.file, { handled: [] });
  }

  private save() {
    writeJson(this.file, this.st);
  }

  private timeout(o: AgentObservation): bigint {
    const t = 3n * o.view.graceBlocks;
    return t < 30n ? 30n : t;
  }

  /** My Shamir share of the current wallet (dealt at the start of the current epoch). */
  private myShare(o: AgentObservation): { share: Uint8Array; index: number } {
    const me = lc(this.d.me.evm);
    const deal = this.d.feed
      .postsOf(this.d.agentId)
      .filter(
        (e) =>
          e.post?.kind === "SHARD_DEAL" &&
          e.post.body.dealEpoch === o.view.epoch &&
          e.post.body.to === me &&
          Number(e.post.body.index) !== 255,
      )
      .at(-1);
    if (!deal) throw new Error(`no share dealt to me for epoch ${o.view.epoch}`);
    const index = Number(deal.post!.body.index);
    const share = openShare({
      agentId: this.d.agentId,
      epoch: o.view.epoch,
      index,
      phase: "deal",
      envelope: bytes(deal.post!.body.envelope),
      keys: this.d.sealKeys,
    });
    return { share, index };
  }

  private expected(o: AgentObservation): Hex {
    return expectedCheckpoint(this.d.feed, this.d.agentId, o.view.epoch, evmToQor(o.view.holder), o.view.checkpoint);
  }

  /** Called on every backup tick. Never throws (logs instead). */
  async tick(o: AgentObservation, tip: bigint): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (this.st.attempt && this.st.attempt.epoch <= o.view.epoch) {
        // the epoch moved (we or someone else won) or our attempt is stale
        if (lc(o.view.holder) !== lc(this.d.me.evm)) {
          this.d.log("attempt-dropped", { agentId: this.d.agentId, attemptEpoch: this.st.attempt.epoch, chainEpoch: o.view.epoch });
          const f = this.seedFile(this.st.attempt.epoch);
          if (existsSync(f)) unlinkSync(f);
        }
        this.st.attempt = undefined;
        this.save();
      }
      if (o.lease.paused || !o.lease.dead) return;
      await this.approveRequests(o, tip);
      await this.candidate(o, tip);
    } catch (e: any) {
      this.d.log("takeover-error", { agentId: this.d.agentId, error: String(e?.message ?? e) });
    } finally {
      this.busy = false;
    }
  }

  // ───────────── approver side ─────────────
  private async approveRequests(o: AgentObservation, tip: bigint): Promise<void> {
    const E1 = o.view.epoch + 1n;
    const me = lc(this.d.me.evm);
    for (const e of this.d.feed.postsOf(this.d.agentId)) {
      if (e.post?.kind !== "TAKEOVER_REQUEST" || e.post.body.newEpoch !== E1) continue;
      const key = e.seq.toString();
      if (this.st.handled.includes(key)) continue;
      const b = e.post.body;
      const cand = lc(b.candidate);
      const reject = (why: string) => {
        this.st.handled.push(key);
        this.save();
        this.d.log("request-rejected", { agentId: this.d.agentId, seq: key, candidate: cand, why });
      };
      if (cand === me) {
        this.st.handled.push(key);
        this.save();
        continue;
      }
      // D22: an attempt that has already outlived its own timeout can never be
      // completed — the candidate itself gives up on exactly this deadline
      // (`tip - a.requestedAt > timeout` below). Approving a dead request costs
      // two on-chain posts (~0.21 QOR) for nothing, and it is worse than
      // wasteful: the approval sets `st.approved`, and a stream of dead
      // requests keeps RENEWING that commitment at `height: tip`, so the live
      // candidate is refused "already approved another candidate" forever
      // instead of winning once the commitment expires. On a cold start against
      // a persisted feed holding hundreds of historical requests this burned
      // HOST_C from 12.0 to 3.1 QOR in minutes AND wedged the agent so no
      // takeover could ever complete. A dead request is skipped, never paid for.
      if (!attemptLive(tip, e.height, this.timeout(o))) { reject("attempt already timed out"); continue; }
      if (e.poster !== evmToQor(cand)) { reject("poster is not the candidate"); continue; }
      if (!o.view.hosts.map(lc).includes(cand) || cand === lc(o.view.holder)) { reject("candidate not an eligible host"); continue; }
      if (lc(o.view.holder) === me) { reject("I am the holder"); continue; }
      if (!mayRequest(o.view, o.lease, cand, e.height, o.slashed)) { reject("candidate not allowed at its inclusion height"); continue; }
      if (b.checkpoint.toLowerCase() !== this.expected(o).toLowerCase()) { reject("wrong start checkpoint"); continue; }
      if (isZeroHex(b.newWallet)) { reject("no new wallet"); continue; }
      const prev = this.st.approved;
      if (prev && prev.epoch === E1 && prev.candidate !== cand && tip - prev.height < this.timeout(o)) { reject("already approved another candidate"); continue; }

      const { share, index } = this.myShare(o);
      const env = sealShare({ agentId: this.d.agentId, epoch: E1, index, phase: "release", share, recipientKem: await kemKeyOf(cand) });
      wipe(share);
      const t = { agentId: this.d.agentId, newEpoch: E1, candidate: cand, checkpoint: b.checkpoint as Hex, newWallet: b.newWallet as Hex };
      const sig = signDigest(this.d.me.pqc.secretKey, dAp(domain(), { ...t, approver: me }));
      const posts = [
        encodePost("APPROVAL", { ...t, approver: me, sig }),
        encodePost("SHARD_RELEASE", { agentId: this.d.agentId, newEpoch: E1, dealEpoch: o.view.epoch, from: me, to: cand, index, envelope: env }),
      ];
      const r = await sendNative(
        this.d.me,
        posts.map((data) => postRollupDataMsg({ poster: this.d.me.cosmos, rollupId: ROLLUP_ID, data }) as Msg),
        { gas: 2 * gasFor("post") },
      );
      this.st.approved = { epoch: E1, candidate: cand, height: tip };
      this.st.handled.push(key);
      this.save();
      evidence("takeover-approval", r.transactionHash, { agentId: this.d.agentId, newEpoch: E1.toString(), candidate: cand, approver: me });
      this.d.log("approved", { agentId: this.d.agentId, newEpoch: E1, candidate: cand, tx: r.transactionHash });
    }
  }

  // ───────────── candidate side ─────────────
  private async candidate(o: AgentObservation, tip: bigint): Promise<void> {
    const E1 = o.view.epoch + 1n;
    const me = lc(this.d.me.evm);
    if (!this.st.attempt) {
      if (!mayRequest(o.view, o.lease, me, tip, o.slashed)) return;
      const { seed, accountId } = newWalletSeed();
      writeFileSync(this.seedFile(E1), sealSeedToSelf(this.d.agentId, E1, seed, this.d.sealKeys.mlkemPublicKey));
      wipe(seed);
      const checkpoint = this.expected(o);
      const req = encodePost("TAKEOVER_REQUEST", {
        agentId: this.d.agentId,
        newEpoch: E1,
        candidate: me,
        deadLeaseUntil: o.lease.leaseUntil,
        checkpoint,
        newWallet: accountId,
      });
      const r = await postBytes(this.d.me, req);
      this.st.attempt = { epoch: E1, newWallet: accountId, checkpoint, requestedAt: tip, requestTx: r.transactionHash };
      this.save();
      evidence("takeover-request", r.transactionHash, { agentId: this.d.agentId, newEpoch: E1.toString(), candidate: me });
      this.d.log("requested", { agentId: this.d.agentId, newEpoch: E1, leaseUntil: o.lease.leaseUntil, tip, tx: r.transactionHash });
      return;
    }
    const a = this.st.attempt;
    if (a.epoch !== E1) return;
    if (tip - a.requestedAt > this.timeout(o)) {
      this.d.log("attempt-timeout", { agentId: this.d.agentId, newEpoch: E1 });
      this.st.attempt = undefined; // a later tick may request again
      this.save();
      return;
    }

    // collect valid approvals + releases addressed to me
    const approvals = new Map<string, { sig: Hex; release?: FeedEntry }>();
    const eligible = new Set(o.view.hosts.map(lc).filter((h) => h !== lc(o.view.holder) && h !== me && !o.slashed.has(h)));
    const D = domain();
    for (const e of this.d.feed.postsOf(this.d.agentId)) {
      const b = e.post?.body;
      if (
        e.post?.kind === "APPROVAL" &&
        b!.newEpoch === E1 &&
        lc(b!.candidate) === me &&
        b!.checkpoint.toLowerCase() === a.checkpoint.toLowerCase() &&
        b!.newWallet.toLowerCase() === a.newWallet.toLowerCase()
      ) {
        const ap = lc(b!.approver);
        if (!eligible.has(ap) || e.poster !== evmToQor(ap) || approvals.has(ap)) continue;
        const ok = await verifyByChainKey(
          ap,
          dAp(D, { agentId: this.d.agentId, newEpoch: E1, candidate: me, checkpoint: a.checkpoint, newWallet: a.newWallet, approver: ap }),
          b!.sig,
        ).catch(() => false);
        if (ok) approvals.set(ap, { sig: b!.sig });
      }
    }
    for (const e of this.d.feed.postsOf(this.d.agentId)) {
      const b = e.post?.body;
      if (e.post?.kind === "SHARD_RELEASE" && b!.newEpoch === E1 && lc(b!.to) === me) {
        const x = approvals.get(lc(b!.from));
        if (x && !x.release && e.poster === evmToQor(lc(b!.from))) x.release = e;
      }
    }
    const ready = [...approvals.entries()].filter(([, x]) => x.release);
    if (ready.length < THRESHOLD - 1) return; // still waiting (we provide the THRESHOLD-th approval ourselves)

    // rebuild the OLD seed in memory and check it against the chain
    const mine = this.myShare(o);
    const shares = [mine.share];
    for (const [, x] of ready.slice(0, THRESHOLD - 1)) {
      const rb = x.release!.post!.body;
      shares.push(
        openShare({ agentId: this.d.agentId, epoch: E1, index: Number(rb.index), phase: "release", envelope: bytes(rb.envelope), keys: this.d.sealKeys }),
      );
    }
    const oldSeed = await rebuildSeed(shares, o.view.wallet);
    shares.forEach(wipe);
    const newSeed = openSeedFromSelf(this.d.agentId, E1, new Uint8Array(readFileSync(this.seedFile(E1))), this.d.sealKeys);

    // 1. deal fresh shares of the NEW seed (before fencing on chain, so the new wallet is always recoverable)
    const newShares = await splitSeed(newSeed);
    wipe(newSeed);
    const kems = await Promise.all(o.view.hosts.map((h) => kemKeyOf(h)));
    const deals = newShares.map((share, i) =>
      encodePost("SHARD_DEAL", {
        agentId: this.d.agentId,
        dealEpoch: E1,
        to: lc(o.view.hosts[i]),
        index: i + 1,
        envelope: sealShare({ agentId: this.d.agentId, epoch: E1, index: i + 1, phase: "deal", share, recipientKem: kems[i] }),
      }),
    );
    newShares.forEach(wipe);
    const dealTx = await sendNative(
      this.d.me,
      deals.map((data) => postRollupDataMsg({ poster: this.d.me.cosmos, rollupId: ROLLUP_ID, data }) as Msg),
      { gas: deals.length * gasFor("post") },
    );
    evidence("resurrection-deal", dealTx.transactionHash, { agentId: this.d.agentId, dealEpoch: E1.toString() });

    // 2. fence on chain: quorum takeover (our own approval + THRESHOLD-1 others)
    const t = { agentId: this.d.agentId, newEpoch: E1, candidate: me, checkpoint: a.checkpoint, newWallet: a.newWallet };
    const mySig = signDigest(this.d.me.pqc.secretKey, dAp(D, { ...t, approver: me }));
    const approvers = [me, ...ready.slice(0, THRESHOLD - 1).map(([ap]) => ap as Address)];
    const sigs = [mySig, ...ready.slice(0, THRESHOLD - 1).map(([, x]) => x.sig)];
    let rc;
    try {
      rc = await write(this.d.me, "recordTakeover", [t, approvers, sigs], "record-takeover");
    } catch (e: any) {
      this.d.log("takeover-lost", { agentId: this.d.agentId, newEpoch: E1, error: String(e?.shortMessage ?? e?.message ?? e) });
      wipe(oldSeed);
      this.st.attempt = undefined;
      this.save();
      return;
    }

    // 3. move the funds from the old wallet to the new one (signed by the old key, in memory only)
    const oldKey = new L2Key(oldSeed);
    wipe(oldSeed);
    this.d.mirror.catchUp();
    const { nonce, balance } = this.d.mirror.account(oldKey.accountId);
    if (balance > 0n) {
      const mv = await postBytes(this.d.me, oldKey.transfer(nonce, a.newWallet, balance));
      evidence("resurrection-funds", mv.transactionHash, { agentId: this.d.agentId, amount: balance.toString() });
    }
    oldKey.destroy();

    // 4. the signed certificate
    const cert = {
      agentId: this.d.agentId,
      oldEpoch: o.view.epoch,
      newEpoch: E1,
      oldHost: lc(o.view.holder),
      newHost: me,
      fromCheckpoint: a.checkpoint,
      oldWallet: o.view.wallet,
      newWallet: a.newWallet,
      takeoverTx: rc.transactionHash as Hex,
    };
    const certSig = signDigest(this.d.me.pqc.secretKey, dRc(D, cert));
    const cp = await postBytes(this.d.me, encodePost("RESURRECTION", { ...cert, sig: certSig }));
    evidence("resurrection-cert", cp.transactionHash, {
      agentId: this.d.agentId,
      newEpoch: E1.toString(),
      newHost: me,
      takeoverTx: rc.transactionHash,
    });
    this.d.log("resurrected", { agentId: this.d.agentId, newEpoch: E1, from: cert.oldHost, approvers, takeoverTx: rc.transactionHash, certTx: cp.transactionHash });
    appendFileSync(
      join(stateDir("metrics"), "resurrections.ndjson"),
      JSON.stringify({
        t: new Date().toISOString(),
        agentId: this.d.agentId,
        newEpoch: E1.toString(),
        deadAfter: o.lease.leaseUntil.toString(),
        requestedAt: a.requestedAt.toString(),
        recordedAtTip: tip.toString(),
        newHost: me,
      }) + "\n",
    );
    this.st.attempt = undefined;
    this.save();
  }
}
