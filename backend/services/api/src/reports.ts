import { join } from "node:path";
import { keccak256, toBytes, type Hex } from "viem";
import { account, stateDir, writeJson } from "@lazarus/core/env";
import { makeLLM } from "@lazarus/core/llm";
import { encodePost } from "@lazarus/core/codec";
import { postBytes } from "@lazarus/core/wallet";
import { evidence } from "@lazarus/core/log";

const llm = makeLLM();

export const reportFile = (hash: string) => join(stateDir("reports"), `${hash}.json`);

/**
 * A plain-English incident report for the owner, written from STRUCTURED FACTS
 * ONLY. The model never sees the chain, a log, or free text — just the JSON
 * taken from the decoded post — so it has nothing to invent with. The facts are
 * stored next to the text and the hash of the whole thing is posted on chain,
 * so a report can be checked against what it claims to describe.
 *
 * INCIDENT posts come from OPERATOR, because reports are written by the owner
 * node (this API), not by a host. (ICD §6.2 row amended at join time.)
 */
export async function writeIncident(
  agentId: Hex,
  epoch: bigint,
  kind: string,
  facts: Record<string, unknown>,
): Promise<{ text: string; hash: Hex }> {
  const system =
    "You write incident reports for an AI agent's owner. Use ONLY the JSON facts given. Do not add numbers, names or causes that are not in the facts. 4 sentences maximum, plain English, first person as the agent.";
  const text = await llm.complete(system, JSON.stringify({ kind, ...facts }), 300);
  const body = { agentId, epoch: epoch.toString(), kind, facts, text, model: llm.model, at: new Date().toISOString() };
  const hash = keccak256(toBytes(JSON.stringify(body)));
  writeJson(reportFile(hash), body);
  const r = await postBytes(
    await account("OPERATOR"),
    encodePost("INCIDENT", { agentId, epoch, reportHash: hash, uri: `lazarus-report://${hash}` }),
  );
  // `reportKind`, not `kind`: see D23 in log.ts — a `kind` field here used to
  // shadow the evidence kind itself.
  evidence("incident-report", r.transactionHash, { agentId, reportKind: kind, hash });
  return { text, hash };
}
