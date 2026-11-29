import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Check } from "../types.js";

/**
 * Exact evidence kinds, checked against what the code actually emits — see the
 * headings of evidence/EVIDENCE.md. The doc's list has `anchor`, which nothing
 * emits (the batcher writes `batch-submit` with `anchored: true`), and it omits
 * the resurrection kinds altogether, which are the centrepiece of the whole
 * submission. Both corrected here.
 */
const NEED: { kind: string; claim: string }[] = [
  { kind: "genesis-post", claim: "an agent was born with its key split into five sealed shares" },
  { kind: "batch-submit", claim: "ML-DSA-87-anchored settlement batches" },
  { kind: "evm:record-takeover", claim: "a takeover recorded on chain against a quorum of ML-DSA-87 approvals" },
  { kind: "resurrection-cert", claim: "a signed resurrection certificate" },
  { kind: "withdrawal-executed", claim: "L2 → L1 withdrawal paid against a Merkle proof" },
  { kind: "fraud-challenge", claim: "a wrong batch challenged and rejected, submitter bond slashed" },
  { kind: "equivocation-slash", claim: "a cloned host slashed on an on-chain pqcVerify equivocation proof" },
  { kind: "owner-rewind", claim: "Surgical Rewind approved by the owner" },
  { kind: "owner-withdraw", claim: "owner-approved cash-out" },
  { kind: "incident-report", claim: "a plain-English incident report anchored by hash" },
];

/** Submission docs live at the repo root; the gate runs from backend/. */
const DOCS = ["README.md", "THREAT_MODEL.md", "LIMITS.md", "AI_USAGE.md", "COSTS.md"];
const find = (f: string) => [f, join("docs", f), join("..", f)].find((p) => existsSync(p));

export const checks: Check[] = [
  {
    id: "p34-evidence-complete",
    title: "the evidence pack has a tx for every headline claim, and the submission docs exist",
    kind: "read",
    run: async (ctx) => {
      if (!existsSync("evidence/evidence.ndjson")) throw new Error("run pnpm evidence:pack");
      const kinds = new Set(
        readFileSync("evidence/evidence.ndjson", "utf8")
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l).kind as string),
      );
      const missing = NEED.filter((x) => !kinds.has(x.kind));
      // Name the claim, not just the kind: a missing line here means a sentence
      // in the README has nothing behind it, which is the only thing this gate
      // exists to prevent.
      if (missing.length) {
        throw new Error(`no transaction for: ${missing.map((m) => `${m.kind} (${m.claim})`).join("; ")}`);
      }
      const noDoc = DOCS.filter((f) => !find(f));
      if (noDoc.length) throw new Error(`missing: ${noDoc.join(", ")}`);
      ctx.log(`${kinds.size} evidence kinds; all ${NEED.length} headline claims covered; ${DOCS.length} docs present`);
    },
  },
];
