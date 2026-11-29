import type { FastifyInstance } from "fastify";
import { syncSoft } from "./soft.js";
import type { Hex } from "viem";
import { makeLLM } from "@lazarus/core/llm";
import { listAgents } from "@lazarus/core/genesis";
import type { InboxFeed } from "@lazarus/core/feed";
import { Mirror } from "@lazarus/core/mirror";
import { summarize } from "./read.js";
import type { VoiceReply } from "./types.js";

const INTENTS = [
  "status",
  "explain",
  "rewind",
  "forget",
  "withdraw",
  "pause",
  "resume",
  "create_agent",
  "kill_host",
  "unknown",
] as const;
const MUTATING = new Set(["rewind", "forget", "withdraw", "pause", "resume", "create_agent"]);
const llm = makeLLM();
/** Any provider other than the mock. The doc tested for "anthropic"; we run GPT. */
const REAL_LLM = llm.model !== "mock-1";

/** Deterministic fallback classifier (also used when LZ_LLM=mock). */
export function classify(text: string): VoiceReply["intent"] {
  const t = text.toLowerCase();
  if (/what happened|explain|why/.test(t)) return "explain";
  if (/rewind|undo|remove .*poison|clean/.test(t)) return "rewind";
  if (/forget|erase|shred/.test(t)) return "forget";
  if (/withdraw|cash out|send .* to me/.test(t)) return "withdraw";
  if (/pause|sleep|stop working/.test(t)) return "pause";
  if (/resume|wake|continue/.test(t)) return "resume";
  if (/new agent|create/.test(t)) return "create_agent";
  if (/kill|pull the plug/.test(t)) return "kill_host";
  if (/status|how is|alive|where/.test(t)) return "status";
  return "unknown";
}

/**
 * Voice maps a sentence to exactly ONE intent from a fixed enum. Read-only
 * intents are answered from facts. Every state-changing intent comes back as a
 * *proposal* the frontend must turn into the normal Touch ID + ML-DSA-87
 * approval. Nothing here changes state, by construction — the route has no
 * write path at all, so no prompt can talk it into one.
 */
export function voiceRoutes(app: FastifyInstance, feed: InboxFeed) {
  const mirror = new Mirror(feed);
  app.post<{ Body: { text: string; agentId?: Hex } }>("/v1/voice/intent", async (req): Promise<VoiceReply> => {
    const text = String(req.body?.text ?? "");
    const agentId = req.body.agentId ?? (listAgents().at(-1)?.agentId as Hex | undefined);
    let intent = classify(text);
    if (REAL_LLM) {
      const out = await llm
        .complete(`Classify the user's request into exactly one of: ${INTENTS.join(", ")}. Answer with the single word only.`, text, 5)
        .catch(() => "");
      const w = out.trim().toLowerCase() as VoiceReply["intent"];
      // The enum is the gate: a model that answers anything else is ignored and
      // the deterministic classifier stands.
      if ((INTENTS as readonly string[]).includes(w)) intent = w;
    }
    if (!agentId) return { intent, say: "You have no agents yet. Say: create a new agent." };
    await syncSoft(feed, app.log);
    const d = await summarize(feed, mirror, agentId);
    const facts = {
      name: d.name,
      epoch: d.epoch,
      holder: d.holderRole,
      alive: d.alive,
      paused: d.paused,
      walletBalanceQor: (Number(d.walletBalance) / 1e6).toFixed(3),
      resurrections: d.resurrections.length,
      lastResurrection: d.resurrections.at(-1) ?? null,
    };

    if (intent === "status" || intent === "explain") {
      const say = REAL_LLM
        ? await llm
            .complete(
              "Answer in at most 2 sentences using ONLY these facts. Never invent anything.",
              JSON.stringify({ question: text, facts }),
              120,
            )
            .catch(() => "")
        : "";
      return {
        intent,
        say:
          say ||
          `${d.name} is ${d.paused ? "paused" : d.alive ? "alive" : "between hosts"} on ${d.holderRole}, epoch ${d.epoch}, holding ${facts.walletBalanceQor} QOR. It has been resurrected ${facts.resurrections} time(s).`,
      };
    }
    if (intent === "kill_host") {
      return { intent, say: `Use the Kill the host button to stop ${d.holderRole}.`, proposal: { kind: "kill_host", agentId } };
    }
    if (MUTATING.has(intent)) {
      return { intent, say: `I can ${intent.replace("_", " ")} — confirm with Touch ID.`, proposal: { kind: intent, agentId } };
    }
    return {
      intent: "unknown",
      say: "Sorry, I can check status, explain what happened, rewind, forget, withdraw, pause or resume.",
    };
  });
}
