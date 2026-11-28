/**
 * `pnpm llm:test` — one real call to the configured provider, with token counts
 * and an estimated cost. Run it before a demo to confirm the key works and to
 * see what a run will spend.
 */
import { makeLLM, usage } from "@lazarus/core/llm";

const llm = makeLLM();
console.log(`provider: ${process.env.LZ_LLM ?? "mock"}  model: ${llm.model}\n`);

const system =
  "You write incident reports for an AI agent's owner. Use ONLY the JSON facts given. Do not add numbers, names or causes that are not in the facts. 4 sentences maximum, plain English, first person as the agent.";
const facts = JSON.stringify({
  kind: "resurrected",
  oldEpoch: "1",
  newEpoch: "2",
  oldHost: "0x7f91A714",
  newHost: "0x68F39441",
  fromCheckpoint: "0xab12cd34",
  height: "10871551",
});

const t = Date.now();
const out = await llm.complete(system, facts, 300);
const ms = Date.now() - t;

console.log(`--- report (${ms} ms) ---`);
console.log(out);
console.log(`---\n`);
console.log(`tokens: ${usage.inTokens} in / ${usage.outTokens} out`);

// gpt-5.4-mini list price at time of writing; adjust if yours differs.
const IN_PER_M = 0.25;
const OUT_PER_M = 2.0;
const cost = (usage.inTokens / 1e6) * IN_PER_M + (usage.outTokens / 1e6) * OUT_PER_M;
if (usage.calls > 0 && cost > 0) {
  console.log(`cost this call: ~$${cost.toFixed(6)}`);
  console.log(`=> roughly ${Math.floor(10 / cost).toLocaleString()} calls per $10 of credit`);
}
