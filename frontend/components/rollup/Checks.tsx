"use client";
import type { ReceiptVerification } from "@/lib/types";
import { Badge } from "@/components/ui";

const LABEL: Record<keyof ReceiptVerification["checks"], string> = {
  rollupLayerBinding: "Rollup belongs to the anchored layer",
  batchStateRoot: "Batch state root matches the chain",
  anchorOnChain: "Anchor found on QoreChain",
  creatorAuthority: "Signer key read from the chain, not from the receipt",
  pqcSignature: "ML-DSA-87 anchor signature verifies",
  chainBinding: "Receipt names this chain",
};

export function Checks({ v }: { v: ReceiptVerification }) {
  return (
    <div className="stack">
      <div className="row">
        <Badge tone={v.valid ? "ok" : "bad"}>{v.valid ? "Verified" : "Not verified"}</Badge>
        <span className="xs dim">mode: {v.mode === "chain" ? "reproduced from live chain state" : "signature only"}</span>
      </div>
      <ul className="steps">
        {(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => (
          <li key={k} data-state={v.checks[k] ? "done" : "next"} style={v.checks[k] ? undefined : { color: "var(--bad)" }}>
            {LABEL[k]}
          </li>
        ))}
      </ul>
      {v.reason && <span className="xs" style={{ color: "var(--bad)" }}>{v.reason}</span>}
    </div>
  );
}
