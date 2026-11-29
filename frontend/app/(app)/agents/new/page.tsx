"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { LedReadout } from "@/components/ui/Led";
import { useOwner } from "@/hooks/useOwner";
import { useApproval } from "@/components/approval/ApprovalProvider";
import { Btn, Empty, Field, LoadError, Note, Skeleton } from "@/components/ui";
import { Chapter, Hero } from "@/components/ui/Layout";
import { parseQor, qor } from "@/lib/format";

const PROFILES = {
  demo: { lease: 15, grace: 6, hb: "8 s", cost: "~50 QOR / hour", use: "Use while recording the takeover." },
  steady: { lease: 45, grace: 15, hb: "25 s", cost: "~16 QOR / hour", use: "Use when leaving the agent running." },
} as const;
type Profile = keyof typeof PROFILES;

export default function NewAgentPage() {
  const router = useRouter();
  const { owner, ready } = useOwner();
  const { request } = useApproval();
  const catalog = usePoll(api.catalog, 0);
  const agents = usePoll(api.agents, 0);

  const [name, setName] = useState("");
  const [profile, setProfile] = useState<Profile>("demo");
  const [title, setTitle] = useState("");
  const [pages, setPages] = useState<number[]>([]);
  const [deposit, setDeposit] = useState("");
  const [waiting, setWaiting] = useState<{ since: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [err, setErr] = useState<string>();

  // default: every page selected, deposit = cost of all pages + 1 QOR margin
  useEffect(() => {
    if (catalog.data && pages.length === 0) {
      const all = catalog.data.pages.map((p) => p.id);
      setPages(all);
      setDeposit(((Number(catalog.data.priceUqor) * all.length) / 1e6 + 1).toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.data]);

  // wait for the agent to be listed, then open it
  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const poll = setInterval(async () => {
      try {
        const list = await api.agents();
        const hit = list.find((a) => a.name === name.trim());
        if (hit) router.push(`/agents/${hit.agentId}`);
      } catch {
        /* keep waiting */
      }
      if (Date.now() - waiting.since > 180_000) {
        setWaiting(null);
        setErr("The agent did not appear within 3 minutes. Check the API log (genesis runs in the background) and the Live events.");
      }
    }, 3_000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [waiting, name, router]);

  const price = BigInt(catalog.data?.priceUqor ?? "0");
  const minDeposit = price * BigInt(pages.length);
  const depUqor = parseQor(deposit);
  const taken = useMemo(() => new Set((agents.data ?? []).map((a) => a.name)), [agents.data]);

  const errors = {
    name: !name ? undefined : !/^[a-z0-9-]{3,32}$/.test(name) ? "3–32 characters: a-z, 0-9, -" : taken.has(name) ? "An agent with this name exists" : undefined,
    title: !title ? undefined : title.trim().length < 3 || title.trim().length > 120 ? "3–120 characters" : undefined,
    pages: pages.length === 0 ? "Pick at least one page" : undefined,
    deposit: !deposit ? undefined : depUqor === undefined ? "Enter an amount like 2 or 1.5" : depUqor < minDeposit ? `At least ${qor(minDeposit)} to pay for the pages` : undefined,
  };
  const valid = !!name && !!title && !!depUqor && !errors.name && !errors.title && !errors.pages && !errors.deposit;

  const create = async () => {
    if (!owner || !depUqor) return;
    setErr(undefined);
    const r = await request({
      title: `Create ${name}`,
      rows: [
        ["Profile", `${profile}: lease ${PROFILES[profile].lease} blocks, heartbeat every ${PROFILES[profile].hb}`],
        ["Task", title.trim()],
        ["Pages", pages.join(", ")],
        ["Deposit", qor(depUqor)],
        ["Key", "Wallet seed split into 5 shares, 3 needed, each sealed with ML-KEM-1024 to one host"],
      ],
      preparingText: "posting sealed key shares (can take up to a minute)",
      prepare: () => api.prepareAgent({ ownerId: owner.ownerId, name: name.trim(), profile, title: title.trim(), pages, depositQor: Number(deposit) }),
      after: "Registration, the genesis post, the deposit and host bonds continue in the background.",
    });
    if (r) setWaiting({ since: Date.now() });
  };

  if (!ready) return <Skeleton h={300} />;
  if (!owner)
    return (
      <>
        <title>New agent · LAZARUS</title>
        <Hero title="New agent" sub="Pick pages, fund it, start it." lede="An agent is owned by a passkey: the owner approves its creation and every action after it." />
        <Empty title="No owner on this device" action={<Link className="btn primary" href="/owner">Set up owner</Link>}>
          Set up this device as owner first. It takes one fingerprint.
        </Empty>
      </>
    );

  return (
    <>
      <title>New agent · LAZARUS</title>
      <Hero
        title="New agent"
        sub="Pick pages, fund it, start it."
        lede="The agent reads the pages you pick, pays for each one from its own wallet, and writes a report. Its key never exists on one machine at rest."
        side={
          <div className="readouts">
            <LedReadout
              text={String(pages.length)}
              strip="PAGES"
              status={catalog.data ? (pages.length ? "on" : "blink") : "off"}
              width={2}
              density={3}
              caption={catalog.data ? <>Minimum deposit <b>{qor(minDeposit)}</b></> : "Loading the catalog"}
            />
          </div>
        }
      />

      {catalog.error && <LoadError error={catalog.error} retry={catalog.refresh} />}
      {waiting ? (
        <Chapter n={1} title="Starting on chain" intro="Registering on LazarusControl, posting GENESIS, depositing and bonding five hosts. This page opens the agent when it is listed.">
          <div className="row" style={{ gap: 32 }}>
            <LedReadout text={String(Math.round((now - waiting.since) / 1000))} strip="SECONDS" status="blink" width={3} />
            <p className="muted" style={{ maxWidth: 360 }}>
              Deposit {qor(depUqor)} for {pages.length} page{pages.length === 1 ? "" : "s"} on the {profile} profile.
            </p>
          </div>
        </Chapter>
      ) : (
        <>
          <Chapter n={1} title="Name and profile" intro="The profile sets how fast a dead host is noticed, and how much the heartbeats cost.">
            <Field label="Name" error={errors.name} hint="Lowercase letters, digits and dashes." htmlFor="ag-name">
              <input id="ag-name" className="input mono" value={name} onChange={(e) => setName(e.target.value.toLowerCase())} spellCheck={false} autoComplete="off" placeholder="research-agent" />
            </Field>
            <div className="grid grid-2">
              {(Object.keys(PROFILES) as Profile[]).map((p) => (
                <label key={p} className="choice">
                  <input type="radio" name="profile" checked={profile === p} onChange={() => setProfile(p)} />
                  <span className="stack" style={{ gap: 4 }}>
                    <b style={{ fontSize: 20, letterSpacing: "-0.03em", fontWeight: 500 }}>{p}</b>
                    <span className="small muted">
                      lease {PROFILES[p].lease} blocks · grace {PROFILES[p].grace} · heartbeat {PROFILES[p].hb}
                    </span>
                    <span className="xs dim">
                      {PROFILES[p].cost} (planning estimate). {PROFILES[p].use}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </Chapter>

          <Chapter n={2} title="Task" intro="One question. The agent's report answers it from the pages it reads.">
            <Field label="Task" error={errors.title} hint="3–120 characters." htmlFor="ag-title">
              <input id="ag-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What does the report need to answer?" />
            </Field>
          </Chapter>

          <Chapter
            n={3}
            title="Pages to read"
            intro={catalog.data ? `Each page costs ${qor(catalog.data.priceUqor)}, paid from the agent's own wallet to the provider.` : "Loading the provider's catalog."}
            rail={<p className="xs dim" style={{ maxWidth: 320 }}>Keep page 4 selected to see the agent flag an injected instruction, and Surgical Rewind remove it.</p>}
          >
            {!catalog.data ? (
              <Skeleton h={220} />
            ) : (
              <div className="grid grid-2" style={{ gap: "12px 32px" }}>
                {catalog.data.pages.map((p) => (
                  <label key={p.id} className="choice">
                    <input
                      type="checkbox"
                      checked={pages.includes(p.id)}
                      onChange={(e) => setPages((s) => (e.target.checked ? [...s, p.id].sort((a, b) => a - b) : s.filter((x) => x !== p.id)))}
                    />
                    <span className="small">
                      <span className="mono dim">{String(p.id).padStart(2, "0")}</span> {p.title}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {errors.pages && <span className="xs" style={{ color: "var(--bad)" }}>{errors.pages}</span>}
          </Chapter>

          <Chapter n={4} title="Fund and create" intro="The deposit moves to the agent's wallet on lazarus-1. One Touch ID approves the whole genesis.">
            <Field label="Deposit (QOR)" error={errors.deposit} hint={`Pages cost ${qor(price)} each. Minimum ${qor(minDeposit)}.`} htmlFor="ag-dep">
              <input id="ag-dep" className="input" inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </Field>
            {err && <Note tone="bad">{err}</Note>}
            <div className="row" style={{ gap: 24 }}>
              <Btn variant="signal" size="big" onClick={create} disabled={!valid}>
                Create with Touch ID
              </Btn>
              <span className="small dim">
                {name || "unnamed"} · {profile} · {pages.length} page{pages.length === 1 ? "" : "s"} · {depUqor !== undefined ? qor(depUqor) : "—"}
              </span>
            </div>
          </Chapter>
        </>
      )}
    </>
  );
}
