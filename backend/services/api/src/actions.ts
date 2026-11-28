import type { FastifyInstance } from "fastify";
import { keccak256, type Hex } from "viem";
import { account } from "@lazarus/core/env";
import { ACTION, dRet, encForget, encRewind, encWithdraw } from "@lazarus/core/codec";
import { createAgent, type Profile } from "@lazarus/core/genesis";
import { domain, write } from "@lazarus/core/control";
import { nextOwnerNonce, ownerActionDigest, ownerActionPost } from "@lazarus/core/owner";
import { observe } from "@lazarus/core/observe";
import { postBytes } from "@lazarus/core/wallet";
import { makeRest } from "@lazarus/core/rest";
import { evidence } from "@lazarus/core/log";
import { bytes } from "@lazarus/core/bytes";
import type { InboxFeed } from "@lazarus/core/feed";
import { ownerById, owners } from "./store.js";
import { prepareApproval } from "./owner.js";

type Kind = "rewind" | "forget" | "withdraw" | "pause" | "resume" | "retire";

export function actionRoutes(app: FastifyInstance, feed: InboxFeed) {
  /** Prepare an owner action: returns the digest + WebAuthn options. Nothing happens until /v1/approvals/submit. */
  app.post<{ Body: { ownerId: string; agentId: Hex; kind: Kind; args?: Record<string, string | string[]> } }>(
    "/v1/actions/prepare",
    async (req, reply) => {
      const owner = ownerById(req.body.ownerId);
      if (!owner) return reply.code(404).send({ error: "unknown owner" });
      const { agentId, kind, args = {} } = req.body;
      await feed.sync();
      const o = await observe(feed, agentId, BigInt(await makeRest().getLatestHeight()));

      // The chain decides who owns an agent, not this process: compare the
      // registered ownerKeyHash with the hash of the key we hold for this
      // owner. Without it, any registered passkey could act on any agent.
      if (o.view.ownerKeyHash.toLowerCase() !== keccak256(bytes(owner.pubkey)).toLowerCase()) {
        return reply.code(403).send({ error: "this owner does not own that agent" });
      }

      if (kind === "retire") {
        const nonce = 1n;
        const digest = dRet(domain(), { agentId, nonce });
        return prepareApproval(owner, digest, { kind, agentId }, async (sig) => {
          const rc = await write(await account("OPERATOR"), "retire", [agentId, nonce, sig], "retire-agent");
          evidence("owner-retire", rc.transactionHash, { agentId, via: "api+touchid" });
          return { evmTx: rc.transactionHash };
        });
      }

      const action = { rewind: ACTION.REWIND, forget: ACTION.FORGET, withdraw: ACTION.WITHDRAW, pause: ACTION.PAUSE, resume: ACTION.RESUME }[
        kind
      ];
      if (!action) return reply.code(400).send({ error: `unknown action ${kind}` });

      const sources = (Array.isArray(args.sources) ? args.sources : args.sources ? [args.sources] : []) as Hex[];
      if (kind === "rewind" && !sources.length) return reply.code(400).send({ error: "rewind needs at least one source id" });
      if (kind === "forget" && args.mem === undefined) return reply.code(400).send({ error: "forget needs mem" });
      if (kind === "withdraw" && (!args.to || !args.amountQor)) return reply.code(400).send({ error: "withdraw needs to and amountQor" });

      const params: Hex =
        kind === "rewind"
          ? encRewind(sources)
          : kind === "forget"
            ? encForget(BigInt(args.mem as string))
            : kind === "withdraw"
              ? encWithdraw(String(args.to), BigInt(Math.round(Number(args.amountQor) * 1e6)))
              : "0x";
      const nonce = nextOwnerNonce(o);
      const digest = ownerActionDigest(agentId, action, nonce, params);
      return prepareApproval(owner, digest, { kind, agentId, nonce: nonce.toString(), args }, async (sig) => {
        const r = await postBytes(await account("OPERATOR"), ownerActionPost(agentId, action, nonce, params, sig));
        evidence(`owner-${kind}`, r.transactionHash, { agentId, nonce: nonce.toString(), via: "api+touchid" });
        return { tx: r.transactionHash };
      });
    },
  );

  /**
   * Genesis through the same gate: the owner's ML-DSA-87 key signs D_REG after
   * Touch ID. `createAgent` posts the shard deals first, then waits inside
   * `signRegister` for the approval; after it, registration, the GENESIS post,
   * the deposit and the bonds continue in the background (30–60 s). The UI
   * follows that through /v1/events.
   */
  app.post<{ Body: { ownerId: string; name: string; profile: Profile; title: string; pages: number[]; depositQor: number } }>(
    "/v1/agents/prepare",
    async (req, reply) => {
      const owner = ownerById(req.body.ownerId);
      if (!owner) return reply.code(404).send({ error: "unknown owner" });
      let resolveSig!: (s: Hex) => void;
      let rejectSig!: (e: Error) => void;
      const sigPromise = new Promise<Hex>((res, rej) => ((resolveSig = res), (rejectSig = rej)));
      sigPromise.catch(() => undefined); // the timeout below must not become an unhandled rejection
      const digestPromise = new Promise<Hex>((resolveDigest, rejectDigest) => {
        const job = createAgent(
          {
            name: req.body.name,
            profile: req.body.profile,
            task: { title: req.body.title, pages: req.body.pages },
            depositUqor: BigInt(Math.round(req.body.depositQor * 1e6)),
            ownerPubkey: bytes(owner.pubkey),
            signRegister: async (digest) => {
              resolveDigest(digest);
              return sigPromise;
            },
          },
          (m) => app.log.info(m),
        );
        job.then((rec) => app.log.info({ agent: rec }, "genesis done")).catch((e) => {
          rejectDigest(e);
          app.log.error(e);
        });
        setTimeout(() => rejectSig(new Error("genesis approval timed out")), 5 * 60_000);
      });
      const digest = await digestPromise.catch((e: Error) => {
        reply.code(400).send({ error: String(e?.message ?? e) });
        return undefined;
      });
      if (!digest) return reply;
      return prepareApproval(owner, digest, { kind: "create-agent", name: req.body.name, profile: req.body.profile }, async (sig) => {
        resolveSig(sig);
        return { accepted: true, note: "registration, genesis post, deposit and bonds continue in the background; watch /v1/events" };
      });
    },
  );

  app.get("/v1/owners", async () =>
    owners().map((o) => ({
      ownerId: o.ownerId,
      name: o.name,
      ownerKeyHash: keccak256(bytes(o.pubkey)),
      createdAt: o.createdAt,
    })),
  );
}
