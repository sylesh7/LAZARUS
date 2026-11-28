import type { Check } from "../types.js";

export const checks: Check[] = [
  { id: "p21-runtime-unit", title: "memory graph + suspicious source detection", kind: "unit", files: ["services/host/test/runtime.test.ts"] },
  {
    id: "p21-content-up",
    title: "content service answers the catalog and demands payment (start: pnpm content)",
    kind: "read",
    run: async (ctx) => {
      const url = process.env.LZ_CONTENT_URL ?? "http://127.0.0.1:7200";
      const cat = await fetch(`${url}/catalog`).then((r) => r.json());
      if (cat.pages.length !== 6) throw new Error("catalog incomplete");
      const r = await fetch(`${url}/pages/1`);
      if (r.status !== 402) throw new Error(`unpaid page returned ${r.status}, expected 402`);
      ctx.log(`provider ${cat.provider}, price ${cat.priceUqor} uqor`);
    },
  },
];
