"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { LzEvent, VoiceReply } from "@/lib/types";
import { makeRecognizer, speak, stopSpeaking, type SpeechRecognitionLike } from "@/lib/speech";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Btn, Note } from "@/components/ui";

const NARRATE_KEY = "lazarus.narrate";
const NARRATED: LzEvent["type"][] = ["lease-expired", "takeover-requested", "resurrected", "surgery", "slash", "incident"];

const Ctx = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });
export const useVoice = () => useContext(Ctx);

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [narrate, setNarrate] = useState(false);
  useEffect(() => {
    try {
      setNarrate(localStorage.getItem(NARRATE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const setNarrateSaved = (v: boolean) => {
    setNarrate(v);
    try {
      localStorage.setItem(NARRATE_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (!v) stopSpeaking();
  };

  // narration: speak important events, at most one queued behind the current one
  const queued = useRef(0);
  useOnEvent((e) => {
    if (!narrate) return;
    const important = NARRATED.includes(e.type) || (e.type === "batch" && String(e.data.status) === "rejected");
    if (!important || queued.current > 1) return;
    queued.current++;
    speak(e.say);
    setTimeout(() => (queued.current = Math.max(0, queued.current - 1)), 4_000);
  });

  return (
    <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o) }}>
      {children}
      {open && <VoicePanel narrate={narrate} setNarrate={setNarrateSaved} onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function VoicePanel(props: { narrate: boolean; setNarrate: (v: boolean) => void; onClose: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const { owner } = useOwner();
  const { request } = useApproval();
  const agentId = path.match(/^\/agents\/(0x[0-9a-fA-F]{64})/)?.[1];
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<VoiceReply>();
  const [err, setErr] = useState<string>();
  const rec = useRef<SpeechRecognitionLike | null>(null);
  const canListen = typeof window !== "undefined" && !!makeRecognizer();

  const ask = async (q: string) => {
    if (!q.trim()) return;
    setBusy(true);
    setErr(undefined);
    try {
      const r = await api.voice(q.trim(), agentId);
      setReply(r);
      speak(r.say);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const listen = () => {
    const r = makeRecognizer();
    if (!r) return;
    rec.current = r;
    let finalText = "";
    r.onresult = (e) => {
      const res = Array.from(e.results as ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>);
      const t = res.map((x) => x[0].transcript).join(" ");
      setText(t);
      if (res.every((x) => x.isFinal)) finalText = t;
    };
    r.onerror = (e) => {
      setErr(e.error === "not-allowed" ? "Microphone permission was denied." : `Speech recognition: ${e.error}`);
      setListening(false);
    };
    r.onend = () => {
      setListening(false);
      if (finalText) void ask(finalText);
    };
    setListening(true);
    setReply(undefined);
    r.start();
  };

  const act = async () => {
    const p = reply?.proposal;
    if (!p) return;
    const id = p.agentId ?? agentId;
    switch (p.kind) {
      case "pause":
      case "resume":
        if (!owner || !id) return setErr("Set up an owner on /owner first.");
        await request({
          title: `${p.kind === "pause" ? "Pause" : "Resume"} agent (from voice)`,
          rows: [["Action", p.kind], ["Agent", <span key="a" className="mono xs">{id}</span>]],
          prepare: () => api.prepareAction({ ownerId: owner.ownerId, agentId: id, kind: p.kind as "pause" | "resume" }),
        });
        break;
      case "withdraw":
        if (id) router.push(`/agents/${id}?withdraw=1`);
        break;
      case "rewind":
      case "forget":
        if (id) router.push(`/agents/${id}/memory`);
        break;
      case "create_agent":
        router.push("/agents/new");
        break;
      case "kill_host":
        router.push(id ? `/live?agent=${id}&kill=1` : "/live?kill=1");
        break;
    }
    props.onClose();
  };

  const ACT_LABEL: Record<string, string> = {
    pause: "Approve pause with Touch ID",
    resume: "Approve resume with Touch ID",
    withdraw: "Open withdraw",
    rewind: "Open memory to choose what to rewind",
    forget: "Open memory to choose what to forget",
    create_agent: "Open new agent",
    kill_host: "Go to the Stop button",
  };

  return (
    <div className="voice-panel" role="dialog" aria-label="Voice">
      <div className="row-between">
        <b>Voice</b>
        <div className="row">
          <label className="row xs muted">
            <input type="checkbox" checked={props.narrate} onChange={(e) => props.setNarrate(e.target.checked)} /> Narrate live events
          </label>
          <Btn size="sm" variant="ghost" onClick={props.onClose}>
            Close
          </Btn>
        </div>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
      >
        <input className="input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Listening…" : "Ask: how is my agent?"} aria-label="Ask" />
        {canListen && (
          <Btn type="button" onClick={listening ? () => rec.current?.stop() : listen} variant={listening ? "signal" : undefined}>
            {listening ? "Stop" : "Speak"}
          </Btn>
        )}
        <Btn type="submit" busy={busy} disabled={!text.trim()}>
          Ask
        </Btn>
      </form>
      {err && <Note tone="bad">{err}</Note>}
      {reply && (
        <div className="stack">
          <p>{reply.say}</p>
          {reply.proposal && ACT_LABEL[reply.proposal.kind] && (
            <div className="row">
              <Btn variant="signal" onClick={act}>
                {ACT_LABEL[reply.proposal.kind]}
              </Btn>
              <span className="xs dim">Voice never acts on its own.</span>
            </div>
          )}
        </div>
      )}
      {!agentId && <span className="xs dim">Open an agent page to ask about a specific agent. Otherwise the newest agent is used.</span>}
    </div>
  );
}
