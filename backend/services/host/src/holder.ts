import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Hex } from "viem";
import type { EpochKey, SealKeyPair } from "@qorechain/qoreseal";
import { evmToQor, type UnifiedAccount } from "@qorechain/sdk";
import { readJson, stateDir, writeJson, account, ROLLUP_ID } from "@lazarus/core/env";
import type { Peers } from "@lazarus/core/peers";
import type { InboxFeed } from "@lazarus/core/feed";
import type { Mirror } from "@lazarus/core/mirror";
import type { LLM } from "@lazarus/core/llm";
import type { Logger } from "@lazarus/core/log";
import type { AgentObservation } from "@lazarus/core/observe";
import { kemKeyOf, openShare } from "@lazarus/core/seal";
import { walletAccountId } from "@lazarus/core/shards";
import { L2Key, postBytes } from "@lazarus/core/wallet";
import { ACTION, decForget, decRewind, decWithdraw, encodePost as enc } from "@lazarus/core/codec";
import { forgetRoots, surgery } from "@lazarus/core/taint";
import { pendingOwnerActions } from "@lazarus/core/owner";
import { MemoryGraph } from "@lazarus/core/memory";
import { sendNative, type Msg } from "@lazarus/core/native";
import { eqHex, bytes, wipe } from "@lazarus/core/bytes";
import { postRollupDataMsg } from "@qorechain/rdk";
import {
  checkpointById, findMemKey, latestCheckpoint, maxMemEpoch, memKeyPosts, newMemKey, noCheckpoint,
  openCheckpointBlob, openSeedFromSelf, sealCheckpoint, trustedGenesis, ZERO32,
} from "@lazarus/core/vault";
import type { BlobStore } from "./blobs.js";
import { fetchBlob, replicate } from "./http.js";
import { AgentRuntime, type RuntimeState } from "./runtime.js";

export interface HolderDeps {
  agentId: Hex;
  me: UnifiedAccount;
  role: string;
  feed: InboxFeed;
  mirror: Mirror;
  blobs: BlobStore;
  peers: Peers;
  token: string;
  sealKeys: SealKeyPair;
  llm: LLM;
  contentUrl: string;
  log: Logger;
  onSuspicious: (agentId: Hex, nodeId: Hex) => void;
}

interface CkState {
  epoch: bigint;
  seq: bigint;
  lastId: Hex;
}

/** Everything the holder of an epoch does besides heartbeats. */
export class HolderRunner {
  runtime?: AgentRuntime;
  wallet?: L2Key;
  ek?: EpochKey;
  epoch = 0n;
  private ck: CkState;
  /** Set by restore() when the state came from ANOTHER host's checkpoint (a takeover). */
  private inheritedFrom?: Hex;
  private readonly ckFile: string;
  private stepping = false;

  constructor(readonly d: HolderDeps) {
    this.ckFile = join(stateDir(`host-${d.role}`), `ck-${d.agentId}.json`);
    this.ck = readJson<CkState>(this.ckFile, { epoch: 0n, seq: 0n, lastId: ZERO32 });
  }

  get lastCheckpointId(): Hex | undefined {
    return this.ck.epoch === this.epoch && !noCheckpoint(this.ck.lastId) ? this.ck.lastId : undefined;
  }

  seedFile(epoch: bigint) {
    return join(stateDir(`host-${this.d.role}`), `seed-${this.d.agentId}-${epoch}.sealed`);
  }

  /** Obtain the wallet seed for this epoch: epoch 1 from the HANDOFF deal, later from our own sealed file. */
  private loadSeed(o: AgentObservation): Uint8Array {
    if (o.view.epoch === 1n) {
      const me = this.d.me.evm.toLowerCase();
      const deal = this.d.feed
        .postsOf(this.d.agentId)
        .find((e) => e.post?.kind === "SHARD_DEAL" && e.post.body.dealEpoch === 1n && Number(e.post.body.index) === 255 && e.post.body.to === me);
      if (!deal) throw new Error("no HANDOFF deal for me at epoch 1");
      return openShare({ agentId: this.d.agentId, epoch: 1n, index: 255, phase: "deal", envelope: bytes(deal.post!.body.envelope), keys: this.d.sealKeys });
    }
    const f = this.seedFile(o.view.epoch);
    if (!existsSync(f)) throw new Error(`no sealed seed for epoch ${o.view.epoch} (only the host that performed the takeover has it)`);
    return openSeedFromSelf(this.d.agentId, o.view.epoch, new Uint8Array(readFileSync(f)), this.d.sealKeys);
  }

  /** Restore (or create) runtime state for this epoch. */
  private async restore(o: AgentObservation): Promise<RuntimeState> {
    const mineQor = evmToQor(this.d.me.evm);
    const own = latestCheckpoint(this.d.feed, this.d.agentId, o.view.epoch, mineQor);
    const srcId = own?.id ?? (noCheckpoint(o.view.checkpoint) ? undefined : o.view.checkpoint);
    this.inheritedFrom = own ? undefined : srcId;
    if (!srcId) {
      const g = await trustedGenesis(this.d.feed, this.d.agentId);
      if (!g) throw new Error("no trusted GENESIS post");
      const task = JSON.parse(g.task) as RuntimeState["task"];
      return { task, step: 0, nodes: [], done: false };
    }
    const ref = checkpointById(this.d.feed, this.d.agentId, srcId);
    if (!ref) throw new Error(`checkpoint ${srcId} not in the inbox yet`);
    const commit = ref.body.blobCommit as Hex;
    let blob = this.d.blobs.get(commit);
    if (!blob) {
      const others = Object.entries(this.d.peers).filter(([r]) => r !== this.d.role).map(([, p]) => p);
      blob = await fetchBlob(commit, others, this.d.token);
      if (!blob) throw new Error(`blob ${commit} not found locally or at any peer`);
      this.d.blobs.put(blob);
    }
    const ek = findMemKey(this.d.feed, this.d.agentId, ref.body.memEpoch, this.d.sealKeys);
    if (!ek) throw new Error(`no memory key for memEpoch ${ref.body.memEpoch} sealed to me`);
    const snap = openCheckpointBlob<RuntimeState>(blob, ek);
    if (own) this.ck = { epoch: o.view.epoch, seq: own.body.seq, lastId: own.id };
    this.d.log("restored", { agentId: this.d.agentId, from: srcId, step: snap.runtime.step, nodes: snap.runtime.nodes.length });
    return snap.runtime;
  }

  /** Called on every tick while we are holder. Idempotent. */
  async ensureStarted(o: AgentObservation): Promise<void> {
    if (this.runtime && this.epoch === o.view.epoch) return;
    this.stop();
    this.epoch = o.view.epoch;
    const seed = this.loadSeed(o);
    if (!eqHex(walletAccountId(seed), o.view.wallet)) throw new Error("seed does not match the wallet recorded on chain");
    this.wallet = new L2Key(seed);
    wipe(seed);

    // a fresh memory epoch for this holder, sealed to the owner + every host
    this.ek = newMemKey(maxMemEpoch(this.d.feed, this.d.agentId) + 1n);
    const owner = await account("OWNER");
    const kems = [await kemKeyOf(owner.evm), ...(await Promise.all(o.view.hosts.map((h) => kemKeyOf(h))))];
    const posts = memKeyPosts(this.d.agentId, this.ek, kems);
    await sendNative(this.d.me, posts.map((data) => postRollupDataMsg({ poster: this.d.me.cosmos, rollupId: ROLLUP_ID, data }) as Msg), { gas: posts.length * Number(process.env.LZ_GAS_POST ?? 700_000) });

    const state = await this.restore(o);
    this.runtime = new AgentRuntime(state, {
      agentId: this.d.agentId,
      epoch: () => this.epoch,
      memEpoch: () => this.ek!.epoch,
      wallet: () => this.wallet!,
      poster: this.d.me,
      mirror: this.d.mirror,
      llm: this.d.llm,
      contentUrl: this.d.contentUrl,
      log: this.d.log,
      onProgress: () => this.checkpoint(),
      onSuspicious: (n) => this.d.onSuspicious(this.d.agentId, n.id),
    });
    this.runtime.running = true;
    this.d.log("holder-started", { agentId: this.d.agentId, epoch: o.view.epoch, memEpoch: this.ek.epoch, step: state.step });

    /**
     * D16: after a takeover, checkpoint the INHERITED state once, immediately.
     *
     * The doc only checkpoints on task progress, which leaves a gap: a new
     * holder that inherits a finished (or merely slow) task holds state that
     * exists on chain only under the DEAD epoch's memory key. Pinning it under
     * this epoch's key makes the inherited state recoverable by the next
     * takeover without reaching back through a previous epoch's key, and it
     * makes "the new holder restored the memory" observable rather than
     * inferred. One post, ~0.12 QOR, once per epoch.
     */
    if (this.inheritedFrom) {
      const from = this.inheritedFrom;
      this.inheritedFrom = undefined;
      await this.checkpoint();
      this.d.log("inherited-pinned", { agentId: this.d.agentId, epoch: o.view.epoch, from });
    }
  }

  /** Kick one runtime step without blocking the tick (heartbeats must keep flowing). */
  kick(paused: boolean): void {
    if (!this.runtime) return;
    this.runtime.running = !paused;
    if (paused || this.stepping) return;
    this.stepping = true;
    this.runtime
      .step()
      .catch((e) => this.d.log("step-error", { agentId: this.d.agentId, error: String(e?.message ?? e) }))
      .finally(() => (this.stepping = false));
  }

  /**
   * Apply pending owner actions in nonce order.
   *
   * The SURGERY post is the acknowledgement: `pendingOwnerActions` filters on
   * it, so an action is applied at most once however often the holder restarts
   * or the agent changes hands. For WITHDRAW the ack is posted BEFORE the money
   * moves — a crash between the two loses the withdrawal, which is recoverable;
   * the other order could pay twice, which is not.
   */
  async applyOwnerActions(o: AgentObservation): Promise<void> {
    if (!this.runtime || this.stepping) return;
    const pending = pendingOwnerActions(o, this.d.feed.postsOf(this.d.agentId)).sort((a, b) => Number(a.nonce - b.nonce));
    for (const a of pending) {
      const from = this.lastCheckpointId ?? ZERO32;
      if (a.action === ACTION.WITHDRAW) {
        const { recipient, amountUqor } = decWithdraw(a.params);
        await postBytes(
          this.d.me,
          enc("SURGERY", { agentId: this.d.agentId, epoch: this.epoch, actionDigest: a.digest, fromCheckpoint: from, newCheckpoint: from, removed: [] }),
        );
        this.d.mirror.catchUp();
        const { nonce, balance } = this.d.mirror.account(this.wallet!.accountId);
        const amount = amountUqor > balance ? balance : amountUqor;
        const r = await postBytes(this.d.me, this.wallet!.withdraw(nonce, recipient, amount));
        this.d.log("owner-withdraw", { agentId: this.d.agentId, recipient, amount, tx: r.transactionHash });
        continue;
      }
      const roots = a.action === ACTION.REWIND ? decRewind(a.params) : forgetRoots(this.runtime.state.nodes, decForget(a.params));
      const res = surgery(this.runtime.state, roots);
      this.runtime.state = res.state;
      this.runtime.graph = MemoryGraph.from(res.state.nodes);
      if (a.action === ACTION.FORGET) await this.rotateMemoryKey(o); // Phase 29
      await this.checkpoint();
      await postBytes(
        this.d.me,
        enc("SURGERY", {
          agentId: this.d.agentId,
          epoch: this.epoch,
          actionDigest: a.digest,
          fromCheckpoint: from,
          newCheckpoint: this.lastCheckpointId ?? ZERO32,
          removed: res.removed,
        }),
      );
      if (a.action === ACTION.FORGET) await this.shredMemEpoch(decForget(a.params)); // Phase 29
      this.d.log(a.action === ACTION.REWIND ? "surgical-rewind" : "forget", {
        agentId: this.d.agentId,
        removed: res.removed.length,
        nonce: a.nonce,
      });
    }
  }

  /** New memory epoch, sealed to the owner + every host; later checkpoints use it. */
  async rotateMemoryKey(o: AgentObservation): Promise<void> {
    this.ek = newMemKey(maxMemEpoch(this.d.feed, this.d.agentId) + 1n);
    const owner = await account("OWNER");
    const kems = [await kemKeyOf(owner.evm), ...(await Promise.all(o.view.hosts.map((h) => kemKeyOf(h))))];
    const posts = memKeyPosts(this.d.agentId, this.ek, kems);
    await sendNative(
      this.d.me,
      posts.map((data) => postRollupDataMsg({ poster: this.d.me.cosmos, rollupId: ROLLUP_ID, data }) as Msg),
      { gas: posts.length * Number(process.env.LZ_GAS_POST ?? 700_000) },
    );
    this.d.log("memkey-rotated", { agentId: this.d.agentId, memEpoch: this.ek.epoch });
  }

  /**
   * Delete every blob of checkpoints sealed under `mem`, here and on every peer.
   *
   * What this guarantees: our hosts hold no ciphertext of that period and new
   * checkpoints never contain it. What it does NOT: the MEMKEY envelopes for
   * the old epoch stay on chain, so anyone who kept a copy of an old blob AND
   * holds a recipient's ML-KEM secret can still read their copy. Forget cannot
   * erase what someone already took. (Stated in docs/LIMITS.md.)
   */
  async shredMemEpoch(mem: bigint): Promise<void> {
    const commits = this.d.feed
      .postsOf(this.d.agentId)
      .filter((e) => e.post?.kind === "CHECKPOINT" && e.post.body.memEpoch === mem)
      .map((e) => e.post!.body.blobCommit as string);
    let peerDeletes = 0;
    for (const c of commits) {
      this.d.blobs.remove(c);
      for (const [role, p] of Object.entries(this.d.peers)) {
        if (role === this.d.role) continue;
        const r = await fetch(`${p.url}/blobs/${c}`, {
          method: "DELETE",
          headers: { "x-lazarus-token": this.d.token },
          signal: AbortSignal.timeout(5_000),
        }).catch(() => undefined);
        if (r?.ok) peerDeletes++;
      }
    }
    // An unreachable peer keeps its copy: the shred is best-effort by
    // construction, and the gate checks every REACHABLE host. Log the count so
    // a partial shred is visible rather than silent.
    this.d.log("shredded", { agentId: this.d.agentId, memEpoch: mem, blobs: commits.length, peerDeletes });
  }

  async checkpoint(): Promise<void> {
    if (!this.runtime || !this.ek) return;
    const seq = (this.ck.epoch === this.epoch ? this.ck.seq : 0n) + 1n;
    const prev = this.ck.epoch === this.epoch ? this.ck.lastId : ZERO32;
    const st = this.runtime.state;
    const c = sealCheckpoint({
      agentId: this.d.agentId,
      epoch: this.epoch,
      seq,
      prev,
      ek: this.ek,
      runtime: st,
      graphRoot: this.runtime.graph.root(),
      taskStep: st.step,
      nodeCount: st.nodes.length,
    });
    this.d.blobs.put(c.blob);
    const others = Object.entries(this.d.peers).filter(([r]) => r !== this.d.role).map(([role, p]) => ({ role, url: p.url }));
    const replicas = await replicate(c.blob, c.blobCommit, others, this.d.token);
    const r = await postBytes(this.d.me, c.post);
    this.ck = { epoch: this.epoch, seq, lastId: c.id };
    writeJson(this.ckFile, this.ck);
    this.d.log("checkpoint", { agentId: this.d.agentId, epoch: this.epoch, seq, id: c.id, step: st.step, replicas, tx: r.transactionHash });
  }

  stop(): void {
    if (this.runtime) this.runtime.running = false;
    this.runtime = undefined;
    this.wallet?.destroy();
    this.wallet = undefined;
  }
}
