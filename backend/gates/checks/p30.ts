import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p30-owner-unit",
    title: "challenge == digest; ML-DSA-87 owner signature and proof-of-possession binding",
    kind: "unit",
    files: ["services/api/test/owner.test.ts"],
  },
  {
    id: "p30-api-up",
    title: "API answers and issues passkey registration options with user verification required",
    kind: "read",
    run: async (ctx) => {
      const url = process.env.LZ_API_URL ?? "http://127.0.0.1:7300";
      const r = await fetch(`${url}/v1/owner/register/options`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "gate" }),
      })
        .then((x) => x.json() as any)
        .catch(() => {
          throw new Error(`API not answering on ${url} — start it with pnpm api`);
        });
      const sel = r.options?.authenticatorSelection;
      if (sel?.userVerification !== "required") throw new Error("UV not required");
      if (sel?.residentKey !== "required") throw new Error("a discoverable credential is required");
      if (!r.ticket) throw new Error("no registration ticket issued");
      ctx.log(`rpId ${r.options.rp?.id}, UV required, resident key required`);
    },
  },
];
