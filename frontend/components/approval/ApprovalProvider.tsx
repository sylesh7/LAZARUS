"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { Approval } from "@/lib/types";
import { signApproval } from "@/lib/approve";
import { useOwner } from "@/hooks/useOwner";
import { Btn, Hash, Note } from "@/components/ui";
import { TxLink } from "@/components/ui/TxLink";

export interface ApprovalRequest {
  title: string; // "Pause lazarus-demo"
  rows: [string, ReactNode][]; // facts shown before Touch ID
  prepare: () => Promise<Approval>;
  preparingText?: string; // shown while prepare() runs
  after?: string; // one sentence shown when done ("The holder applies it at its next step.")
}
type Result = Record<string, unknown> | undefined;
type Phase = "preparing" | "review" | "touch" | "submitting" | "done" | "error";

const Ctx = createContext<{ request: (r: ApprovalRequest) => Promise<Result> }>({ request: async () => undefined });
export const useApproval = () => useContext(Ctx);

const STEP_OF: Record<Phase, number> = { preparing: 0, review: 1, touch: 2, submitting: 4, done: 5, error: -1 };
const STEPS = ["Prepare", "Review", "Touch ID", "Sign with ML-DSA-87", "Submit"];

export function ApprovalProvider({ children }: { children: ReactNode }) {
  const { owner } = useOwner();
  const [req, setReq] = useState<ApprovalRequest>();
  const [phase, setPhase] = useState<Phase>("preparing");
  const [approval, setApproval] = useState<Approval>();
  const [result, setResult] = useState<Result>();
  const [err, setErr] = useState<string>();
  const resolver = useRef<((r: Result) => void) | undefined>(undefined);

  const request = (r: ApprovalRequest) =>
    new Promise<Result>((resolve) => {
      resolver.current = resolve;
      setReq(r);
      setPhase("preparing");
      setApproval(undefined);
      setResult(undefined);
      setErr(undefined);
      r.prepare().then(
        (a) => {
          setApproval(a);
          setPhase("review");
        },
        (e) => {
          setErr(e instanceof ApiError ? e.message : String((e as Error).message ?? e));
          setPhase("error");
        },
      );
    });

  const approve = async () => {
    if (!approval || !owner) return;
    setErr(undefined);
    try {
      setPhase("touch");
      const signed = await signApproval(approval, owner.ownerKeyHash);
      setPhase("submitting");
      const r = await api.submitApproval({ approvalId: approval.approvalId, ...signed });
      setResult(r.result);
      setPhase("done");
    } catch (e) {
      setErr((e as Error).message);
      setPhase("error");
    }
  };

  const close = () => {
    resolver.current?.(phase === "done" ? result : undefined);
    resolver.current = undefined;
    setReq(undefined);
  };

  const tx = (result?.tx ?? result?.evmTx) as string | undefined;
  const step = STEP_OF[phase];

  return (
    <Ctx.Provider value={{ request }}>
      {children}
      {req && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="approval-title" onKeyDown={(e) => e.key === "Escape" && phase !== "touch" && phase !== "submitting" && close()}>
          <div className="dialog">
            <h3 id="approval-title">{req.title}</h3>
            <dl className="kv">
              {req.rows.map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {approval && (
                <>
                  <dt>Digest</dt>
                  <dd>
                    <Hash value={approval.digest} head={10} tail={8} />
                  </dd>
                </>
              )}
            </dl>

            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s} data-state={phase === "error" ? "next" : i < step ? "done" : i === step || (phase === "touch" && i === 3) ? "active" : "next"}>
                  {s}
                  {i === 0 && phase === "preparing" && req.preparingText ? <span className="dim">: {req.preparingText}</span> : null}
                </li>
              ))}
            </ol>

            {!owner && <Note tone="warn">Set up an owner on this device first (/owner).</Note>}
            {err && <Note tone="bad">{err}</Note>}
            {phase === "done" && (
              <Note tone="ok">
                <div className="stack" style={{ gap: 4 }}>
                  <span>Approved and sent.</span>
                  {tx && (
                    <span className="row xs">
                      Transaction <TxLink hash={tx} />
                    </span>
                  )}
                  {req.after && <span className="xs">{req.after}</span>}
                </div>
              </Note>
            )}

            <div className="row-between">
              <span className="xs dim">The digest is the WebAuthn challenge and the message your owner key signs.</span>
              <div className="row">
                {phase !== "done" && (
                  <Btn variant="ghost" onClick={close} disabled={phase === "touch" || phase === "submitting"}>
                    Cancel
                  </Btn>
                )}
                {phase === "done" ? (
                  <Btn variant="primary" onClick={close}>
                    Close
                  </Btn>
                ) : (
                  <Btn variant="signal" onClick={approve} disabled={!owner || !approval || (phase !== "review" && phase !== "error")} busy={phase === "touch" || phase === "submitting"}>
                    {phase === "error" && approval ? "Try Touch ID again" : "Approve with Touch ID"}
                  </Btn>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
