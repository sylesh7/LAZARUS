import Fastify, { type FastifyInstance } from "fastify";
import type { BlobStore } from "./blobs.js";
import { commitOf } from "./blobs.js";

export async function startHttp(opts: {
  port: number;
  token: string;
  blobs: BlobStore;
  status: () => unknown;
}): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024 });
  app.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_req, body, done) => done(null, body));

  const authed = (h: Record<string, unknown>) => h["x-lazarus-token"] === opts.token;

  app.get("/status", async () => opts.status());

  app.put<{ Params: { commit: string } }>("/blobs/:commit", async (req, reply) => {
    if (!authed(req.headers)) return reply.code(401).send({ error: "token" });
    const body = req.body as Buffer;
    const blob = new Uint8Array(body);
    if (commitOf(blob) !== req.params.commit.toLowerCase()) return reply.code(400).send({ error: "commit mismatch" });
    opts.blobs.put(blob);
    return { ok: true };
  });

  app.get<{ Params: { commit: string } }>("/blobs/:commit", async (req, reply) => {
    if (!authed(req.headers)) return reply.code(401).send({ error: "token" });
    const b = opts.blobs.get(req.params.commit);
    if (!b) return reply.code(404).send({ error: "not found" });
    return reply.type("application/octet-stream").send(Buffer.from(b));
  });

  // Forget (P29): the holder calls this on every peer after a FORGET action.
  // Peer-token only — a blob is ciphertext, but deleting one is still a write.
  app.delete<{ Params: { commit: string } }>("/blobs/:commit", async (req, reply) => {
    if (!authed(req.headers)) return reply.code(401).send({ error: "token" });
    opts.blobs.remove(req.params.commit);
    return { ok: true };
  });

  /**
   * The demo kill switch. Guarded twice: it does not exist unless
   * LZ_ALLOW_DIE=1, and it still needs the peer token. 137 is what SIGKILL
   * would report, so the log reads like a real crash rather than a shutdown.
   * Phase 31's "Kill the host" button calls this on the current holder — the
   * API holds the peer token, the browser never does.
   */
  app.post("/admin/die", async (req, reply) => {
    if (process.env.LZ_ALLOW_DIE !== "1") return reply.code(403).send({ error: "disabled" });
    if (!authed(req.headers)) return reply.code(401).send({ error: "token" });
    setTimeout(() => process.exit(137), 200);
    return { ok: true, dying: true };
  });

  await app.listen({ port: opts.port, host: "0.0.0.0" });
  return app;
}

/** Push a blob to peers; returns the roles that accepted it. */
export async function replicate(blob: Uint8Array, commit: string, peers: { role: string; url: string }[], token: string): Promise<string[]> {
  const ok: string[] = [];
  await Promise.all(
    peers.map(async (p) => {
      try {
        const r = await fetch(`${p.url}/blobs/${commit}`, {
          method: "PUT",
          headers: { "content-type": "application/octet-stream", "x-lazarus-token": token },
          body: Buffer.from(blob),
          signal: AbortSignal.timeout(5_000),
        });
        if (r.ok) ok.push(p.role);
      } catch {}
    }),
  );
  return ok;
}

export async function fetchBlob(commit: string, peers: { url: string }[], token: string): Promise<Uint8Array | undefined> {
  for (const p of peers) {
    try {
      const r = await fetch(`${p.url}/blobs/${commit}`, { headers: { "x-lazarus-token": token }, signal: AbortSignal.timeout(5_000) });
      if (!r.ok) continue;
      const b = new Uint8Array(await r.arrayBuffer());
      if (commitOf(b) === commit.toLowerCase()) return b;
    } catch {}
  }
  return undefined;
}
