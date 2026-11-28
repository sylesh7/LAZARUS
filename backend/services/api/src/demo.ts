import type { FastifyInstance } from "fastify";
import type { Hex } from "viem";
import { getAgent } from "@lazarus/core/control";
import { loadPeers } from "@lazarus/core/peers";
import type { InboxFeed } from "@lazarus/core/feed";
import { roleOf } from "./roles.js";
import { emit } from "./events.js";

let lastKill = 0;

/**
 * The public "Kill the host" button. The API holds the peer token; the browser
 * never does. Rate-limited, because the interesting part is the recovery and
 * two kills in a row would just look broken.
 *
 * A host killed this way stays down — it exits 137. Under systemd
 * (Restart=always, RestartSec=60, Phase 33) it comes back as a BACKUP, ready
 * for the next kill.
 */
export function demoRoutes(app: FastifyInstance, _feed: InboxFeed) {
  app.post<{ Body: { agentId: Hex } }>("/v1/demo/kill", async (req, reply) => {
    const cooldown = Number(process.env.LZ_KILL_COOLDOWN_S ?? 90) * 1000;
    if (Date.now() - lastKill < cooldown) {
      return reply.code(429).send({ error: "the agent is still recovering; try again in a minute" });
    }
    const v = await getAgent(req.body.agentId);
    if (!v.exists) return reply.code(404).send({ error: "unknown agent" });
    const role = await roleOf(v.holder);
    const peer = (loadPeers() as any)[role];
    if (!peer) return reply.code(400).send({ error: "holder is not one of our hosts" });
    const r = await fetch(`${peer.url}/admin/die`, {
      method: "POST",
      headers: { "x-lazarus-token": process.env.LZ_PEER_TOKEN ?? "" },
    }).catch(() => undefined);
    if (!r?.ok) return reply.code(502).send({ error: `host refused (${r?.status ?? "unreachable"}) — is LZ_ALLOW_DIE=1 set on it?` });
    lastKill = Date.now();
    emit("incident", `Someone pulled the plug on ${role}. Watch it come back.`, { role }, req.body.agentId);
    return { killed: role, at: new Date().toISOString() };
  });
}
