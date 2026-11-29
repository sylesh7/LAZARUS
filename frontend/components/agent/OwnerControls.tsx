"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AgentDetail } from "@/lib/types";
import { api } from "@/lib/api";
import { useOwner } from "@/hooks/useOwner";
import { useQueryParam } from "@/hooks/useQuery";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { useAgent } from "@/components/agent/AgentContext";
import { Btn, Field, Panel } from "@/components/ui";
import { isQorAddress, parseQor, qor } from "@/lib/format";

export function OwnerControls({ agent: a }: { agent: AgentDetail }) {
  const { owner } = useOwner();
  const { isOwner, refresh } = useAgent();
  const { request } = useApproval();
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [retireOk, setRetireOk] = useState(false);
  const withdrawRef = useRef<HTMLDivElement>(null);
  const focus = useQueryParam("withdraw");
  useEffect(() => {
    if (focus) withdrawRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus]);

  if (!owner)
    return (
      <div className="empty">
        <h3>No owner on this device</h3>
        <p className="small">Pause, withdraw and retire need the owner passkey. Set it up first.</p>
        <Link className="btn ghost" href="/owner">Set up owner</Link>
      </div>
    );
  if (!isOwner)
    return (
      <div className="empty">
        <h3>Another owner's agent</h3>
        <p className="small">
          It belongs to a different owner key. Agents created with the CLI are controlled with <code>pnpm owner</code>.
        </p>
      </div>
    );

  const base = { ownerId: owner.ownerId, agentId: a.agentId };
  const togglePause = async () => {
    const kind = a.paused ? "resume" : "pause";
    await request({
      title: `${a.paused ? "Resume" : "Pause"} ${a.name}`,
      rows: [
        ["Action", a.paused ? "Resume: the holder starts a new lease and continues the task" : "Pause: heartbeats stop, nothing is spent"],
        ["Agent", a.name],
      ],
      prepare: () => api.prepareAction({ ...base, kind }),
      after: "Hosts read the owner action from the inbox within a few seconds.",
    });
    refresh();
  };

  const uqor = parseQor(amount);
  const balance = BigInt(a.walletBalance);
  const amountErr = amount && (uqor === undefined || uqor === 0n) ? "Enter an amount like 1 or 0.5" : uqor !== undefined && uqor > balance ? `More than the wallet holds (${qor(balance)})` : undefined;
  const toErr = to && !isQorAddress(to) ? "A QoreChain address starts with qor1" : undefined;
  const canWithdraw = !!uqor && !amountErr && isQorAddress(to);

  const withdraw = async () => {
    if (!uqor) return;
    await request({
      title: `Withdraw from ${a.name}`,
      rows: [
        ["Amount", qor(uqor)],
        ["To", <span key="to" className="mono xs">{to.trim()}</span>],
        ["Path", "Rollup withdrawal: paid on QoreChain after the batch's challenge window (about 1 hour)"],
      ],
      prepare: () => api.prepareAction({ ...base, kind: "withdraw", args: { to: to.trim(), amountQor: amount.trim() } }),
      after: "The holder posts the withdrawal; it appears on the Rollup page once batched.",
    });
    setAmount("");
    refresh();
  };

  const retire = async () => {
    await request({
      title: `Retire ${a.name}`,
      rows: [
        ["Action", "Retire: the control contract stops accepting takeovers and returns host bonds"],
        ["Reversible", "No"],
      ],
      prepare: () => api.prepareAction({ ...base, kind: "retire" }),
    });
    refresh();
  };

  return (
    <div className="grid grid-3">
      <Panel title={a.paused ? "Paused" : "Running"}>
        <div className="stack">
          <p className="small muted">{a.paused ? "Resuming starts a fresh lease on the current holder." : "Pausing stops heartbeats and spending. The lease ends; no takeover happens while paused."}</p>
          <div>
            <Btn onClick={togglePause}>{a.paused ? "Resume agent" : "Pause agent"}</Btn>
          </div>
        </div>
      </Panel>

      <Panel title="Withdraw">
        <div className="stack" ref={withdrawRef}>
          <Field label="Amount (QOR)" error={amountErr || undefined} hint={`Wallet: ${qor(balance)}`} htmlFor="wd-amount">
            <input id="wd-amount" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1" />
          </Field>
          <Field label="To address" error={toErr || undefined} htmlFor="wd-to">
            <input id="wd-to" className="input mono" value={to} onChange={(e) => setTo(e.target.value)} placeholder="qor1…" spellCheck={false} />
          </Field>
          <div>
            <Btn onClick={withdraw} disabled={!canWithdraw}>
              Withdraw
            </Btn>
          </div>
        </div>
      </Panel>

      <Panel title="Retire" className="danger">
        <div className="stack">
          <p className="small muted">Ends the agent for good. Withdraw the wallet first.</p>
          <label className="row small">
            <input type="checkbox" checked={retireOk} onChange={(e) => setRetireOk(e.target.checked)} /> I understand this cannot be undone
          </label>
          <div>
            <Btn variant="danger" onClick={retire} disabled={!retireOk}>
              Retire agent
            </Btn>
          </div>
        </div>
      </Panel>
    </div>
  );
}
