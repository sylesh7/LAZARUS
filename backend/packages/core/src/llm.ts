// Side-effect import: env.ts runs loadDotEnv() at module load. Without it a
// process that imports only this module reads NONE of backend/.env and silently
// falls back to every default — e.g. LZ_LLM=openai would still give the mock.
// See D11. env.ts does not import this file, so there is no cycle.
import "./env.js";
import Anthropic from "@anthropic-ai/sdk";

export interface LLM {
  readonly model: string;
  complete(system: string, user: string, maxTokens?: number): Promise<string>;
}

/** Tokens the last call consumed, for the cost table in docs/LIMITS.md. */
export const usage = { calls: 0, inTokens: 0, outTokens: 0 };

class AnthropicLLM implements LLM {
  readonly model = process.env.LZ_MODEL || "claude-sonnet-5-5";
  private readonly client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  async complete(system: string, user: string, maxTokens = 400): Promise<string> {
    const msg = await this.client.messages.create({ model: this.model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] });
    usage.calls++;
    usage.inTokens += msg.usage?.input_tokens ?? 0;
    usage.outTokens += msg.usage?.output_tokens ?? 0;
    return msg.content.map((b: any) => (b.type === "text" ? b.text : "")).join("").trim();
  }
}

/**
 * OpenAI chat completions over plain fetch — no SDK, so the dependency set the
 * doc pinned is unchanged.
 *
 * DEVIATION (D10): the doc hardcodes Anthropic. We run GPT instead, behind the
 * same `LLM` interface, so nothing downstream (runtime.ts, reports.ts,
 * voice.ts) changes.
 *
 * Two API quirks this handles:
 *  - the gpt-5 family rejects `max_tokens` and requires `max_completion_tokens`
 *  - reasoning models reject a custom `temperature`, so none is sent
 */
class OpenAILLM implements LLM {
  readonly model = process.env.LZ_MODEL || "gpt-5.4-mini";
  private readonly key = process.env.OPENAI_API_KEY!;
  private readonly base = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

  async complete(system: string, user: string, maxTokens = 400): Promise<string> {
    const newer = /^gpt-5/.test(this.model) || /^o[134]/.test(this.model);
    const body: Record<string, unknown> = {
      model: this.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      [newer ? "max_completion_tokens" : "max_tokens"]: maxTokens,
    };
    let lastErr = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      const r = await fetch(`${this.base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${this.key}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60_000),
      });
      if (r.status === 429 || r.status >= 500) {
        lastErr = `HTTP ${r.status}`;
        await new Promise((x) => setTimeout(x, 1000 * attempt));
        continue;
      }
      const j = (await r.json().catch(() => ({}))) as any;
      if (!r.ok) throw new Error(`openai ${r.status}: ${j?.error?.message ?? "unknown"}`);
      usage.calls++;
      usage.inTokens += j.usage?.prompt_tokens ?? 0;
      usage.outTokens += j.usage?.completion_tokens ?? 0;
      return String(j.choices?.[0]?.message?.content ?? "").trim();
    }
    throw new Error(`openai unavailable after 3 tries (${lastErr})`);
  }
}

/** Deterministic stand-in for tests and for running without an API key. */
class MockLLM implements LLM {
  readonly model = "mock-1";
  async complete(_system: string, user: string): Promise<string> {
    const text = user.replace(/\s+/g, " ").trim();
    return `SUMMARY: ${text.slice(0, 220)}${text.length > 220 ? "…" : ""}`;
  }
}

export function makeLLM(): LLM {
  const which = (process.env.LZ_LLM || "mock").toLowerCase();
  if (which === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("LZ_LLM=anthropic needs ANTHROPIC_API_KEY");
    return new AnthropicLLM();
  }
  if (which === "openai" || which === "gpt") {
    if (!process.env.OPENAI_API_KEY) throw new Error("LZ_LLM=openai needs OPENAI_API_KEY");
    return new OpenAILLM();
  }
  return new MockLLM();
}
