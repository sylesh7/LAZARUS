import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p31-read-api",
    title: "config, agents, memory, timeline, batches, receipt and SSE all answer",
    kind: "read",
    run: async (ctx) => {
      const url = process.env.LZ_API_URL ?? "http://127.0.0.1:7300";
      const j = async (p: string) => {
        const r = await fetch(url + p).catch(() => {
          throw new Error(`API not answering on ${url} — start it with pnpm api`);
        });
        if (!r.ok) throw new Error(`${p} → ${r.status} ${await r.text()}`);
        return r.json() as any;
      };
      const cfg = await j("/v1/config");
      if (!cfg.control?.startsWith("0x")) throw new Error("config has no control address");
      if (cfg.hosts?.length !== 5) throw new Error(`config lists ${cfg.hosts?.length} hosts`);
      const agents = await j("/v1/agents");
      if (!agents.length) throw new Error("no agents");
      const d = await j(`/v1/agents/${agents.at(-1).agentId}`);
      if (d.hosts.length !== 5) throw new Error("detail does not list all five hosts");
      const mem = await j(`/v1/agents/${d.agentId}/memory`);
      const tl = await j(`/v1/agents/${d.agentId}/timeline?limit=20`);
      if (!tl.length) throw new Error("empty timeline");
      const batches = await j("/v1/batches");
      const ok = batches.find((b: any) => b.status !== "rejected");
      if (!ok) throw new Error("no non-rejected batch to receipt");
      const rc = await j(`/v1/receipts/${ok.index}`);
      if (!rc.verification.valid) throw new Error(`receipt via API not valid: ${rc.verification.reason ?? ""}`);

      // Round-trip the receipt through the public verify endpoint too: that is
      // the one a judge would paste into.
      const again = await fetch(`${url}/v1/receipts/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ receipt: rc.receipt }),
      }).then((r) => r.json() as any);
      if (!again.valid) throw new Error("POST /v1/receipts/verify rejected a receipt it had just issued");

      const ctl = new AbortController();
      const sse = await fetch(url + "/v1/events", { signal: ctl.signal });
      if (!String(sse.headers.get("content-type")).startsWith("text/event-stream")) throw new Error("SSE content-type");
      ctl.abort();
      ctx.log(
        `control ${cfg.control}; agent ${d.name} epoch ${d.epoch} on ${d.holderRole}; memory ${mem.nodes.length} nodes${mem.error ? ` (${mem.error})` : ""}; ${batches.length} batches; timeline ${tl.length}`,
      );
    },
  },
];
