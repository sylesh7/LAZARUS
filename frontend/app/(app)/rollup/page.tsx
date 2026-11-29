"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { ReceiptResponse, ReceiptVerification, SettlementReceipt } from "@/lib/types";
import { usePoll } from "@/hooks/usePoll";
import { useConfig } from "@/hooks/useConfig";
import { Badge, Btn, Empty, Hash, LoadError, Note, Skeleton } from "@/components/ui";
import { Chapter, Facts, Hero, Sequence } from "@/components/ui/Layout";
import { BlockLink } from "@/components/ui/TxLink";
import { LedReadout } from "@/components/ui/Led";
import { Checks } from "@/components/rollup/Checks";
import { batchTone, cap } from "@/lib/status";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export default function RollupPage() {
  const cfg = useConfig();
  const b = usePoll(api.batches, 8_000);
  const [sel, setSel] = useState<number>();
  const [rc, setRc] = useState<{ index: number; data?: ReceiptResponse; error?: string }>();
  const [paste, setPaste] = useState("");
  const [pasteResult, setPasteResult] = useState<{ v?: ReceiptVerification; error?: string; busy?: boolean }>({});

  const rows = [...(b.data ?? [])].sort((x, y) => y.index - x.index);
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  const open = async (index: number, status: string) => {
    setSel(index);
    if (status === "rejected") return setRc({ index, error: "Rejected batches have no settlement receipt." });
    setRc({ index });
    try {
      setRc({ index, data: await api.receipt(index) });
    } catch (e) {
      setRc({ index, error: e instanceof ApiError ? e.message : String(e) });
    }
  };

  const verifyPasted = async () => {
    let r: SettlementReceipt;
    try {
      r = JSON.parse(paste);
      if (typeof r !== "object" || r === null || !("batchIndex" in r)) throw new Error("not a receipt");
    } catch {
      return setPasteResult({ error: "That is not receipt JSON. Paste the file from Download receipt." });
    }
    setPasteResult({ busy: true });
    try {
      setPasteResult({ v: await api.verifyReceipt(r) });
    } catch (e) {
      setPasteResult({ error: (e as Error).message });
    }
  };

  return (
    <>
      <title>Rollup · LAZARUS</title>
      <Hero
        title="Rollup"
        sub="lazarus-1, batched and signed."
        lede="Every heartbeat, checkpoint, key share and approval is a post on this rollup. Batches settle them on QoreChain and stay open to challenge for one hour."
        side={
          <div className="readouts">
            <LedReadout text={String(count("finalized"))} strip="FINALIZED" status={b.data ? "on" : "off"} width={3} density={3} caption="Past the challenge window" />
            <div className="stack" style={{ gap: 24 }}>
              <LedReadout
                text={String(count("submitted") + count("challenged"))}
                strip="PENDING"
                status={!b.data ? "off" : count("submitted") + count("challenged") > 0 ? "blink" : "on"}
                width={2}
              />
              <LedReadout text={String(count("rejected"))} strip="REJECTED" status={b.data ? "on" : "off"} width={2} />
            </div>
          </div>
        }
      >
        <div style={{ marginTop: 32 }}>
          <Facts
            items={[
              ["Rollup", <span key="r" className="mono">{cfg?.rollupId ?? "—"}</span>],
              ["Batches", b.data ? rows.length : "—"],
              ["Inbox consumed", <span key="i" className="mono">{rows[0]?.inboxEnd ?? "—"}</span>],
            ]}
          />
        </div>
      </Hero>

      <Chapter n={1} title="How settlement works" intro="qledger-v1, based sequencing, optimistic: anyone may post, order comes from QoreChain, and a wrong batch can be proven wrong.">
        <Sequence
          at={3}
          steps={[
            { name: "Post", title: "Into the inbox", line: "One transaction per post, at most 6 KiB. Order is fixed the moment QoreChain includes it." },
            { name: "Batch", title: "Anchored", line: "The operator batches 1–64 entries; the rollup creator signs the state root with ML-DSA-87." },
            { name: "Window", title: "Open to challenge", line: "For 3,600 s anyone can re-execute the batch and submit a fraud proof." },
            { name: "Receipt", title: "Settled", line: "A finalized batch yields a settlement receipt anyone can verify against the chain." },
          ]}
        />
      </Chapter>

      <Chapter
        n={2}
        title="Batches"
        intro="Newest first. Click a batch to load its settlement receipt."
        rail={
          rc && (
            <div className="stack" style={{ marginTop: 16 }}>
              <span className="label">Receipt · batch {rc.index}</span>
              {rc.error ? (
                <Note tone={rc.error.startsWith("Rejected") ? "warn" : "bad"}>{rc.error}</Note>
              ) : !rc.data ? (
                <Skeleton h={180} />
              ) : (
                <>
                  <Checks v={rc.data.verification} />
                  <dl className="kv">
                    <dt>State root</dt>
                    <dd>
                      <Hash value={rc.data.receipt.stateRoot} />
                    </dd>
                    <dt>Anchored at</dt>
                    <dd>
                      block <BlockLink height={rc.data.receipt.mainChainHeight} />
                    </dd>
                    <dt>Algorithm</dt>
                    <dd>{rc.data.receipt.algorithm}</dd>
                    <dt>Signature</dt>
                    <dd className="dim">{(rc.data.receipt.pqcSignature.length - 2) / 2} bytes</dd>
                  </dl>
                  <div>
                    <Btn size="sm" onClick={() => download(`receipt-${rc.index}.json`, rc.data!.receipt)}>
                      Download receipt
                    </Btn>
                  </div>
                </>
              )}
            </div>
          )
        }
      >
        {b.error && !b.data && <LoadError error={b.error} retry={b.refresh} />}
        {b.loading && !b.data ? (
          <Skeleton h={300} />
        ) : rows.length === 0 ? (
          <Empty title="No batches yet.">The operator posts the first batch once the inbox has entries.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Status</th>
                  <th className="num">Txs</th>
                  <th>Inbox</th>
                  <th>State root</th>
                  <th className="num">Submitted</th>
                  <th className="num">Final</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.index} className="clickable" aria-selected={sel === r.index} onClick={() => open(r.index, r.status)}>
                    <td className="num mono">{r.index}</td>
                    <td>
                      <Badge tone={batchTone(r.status)}>{cap(r.status)}</Badge>
                    </td>
                    <td className="num mono">{r.txCount}</td>
                    <td className="mono xs">
                      {r.inboxStart}–{r.inboxEnd}
                    </td>
                    <td className="mono xs">{r.stateRoot.slice(0, 10)}…</td>
                    <td className="num">
                      <BlockLink height={r.submittedAt} />
                    </td>
                    <td className="num">{r.finalizedAt ? <BlockLink height={r.finalizedAt} /> : <span className="xs dim">window open</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Chapter>

      <Chapter
        n={3}
        title="Verify a receipt"
        intro="Paste a receipt file. The API rebuilds every field from the live chain and checks the signature with the key the chain holds for the signer."
      >
        <textarea className="textarea" value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} aria-label="Receipt JSON" placeholder='{ "version": 1, "rollupId": "lazarus-1", … }' />
        <div className="row">
          <Btn variant="primary" onClick={verifyPasted} disabled={!paste.trim()} busy={pasteResult.busy}>
            Verify
          </Btn>
          <span className="small dim">Change one character in a valid receipt to see it fail.</span>
        </div>
        {pasteResult.error && <Note tone="bad">{pasteResult.error}</Note>}
        {pasteResult.v && <Checks v={pasteResult.v} />}
      </Chapter>
    </>
  );
}
