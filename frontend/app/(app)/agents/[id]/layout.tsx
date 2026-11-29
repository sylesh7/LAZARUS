"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "@/lib/api";
import { usePoll } from "@/hooks/usePoll";
import { useOnEvent } from "@/hooks/useEvents";
import { useOwner } from "@/hooks/useOwner";
import { Badge, Hash, LoadError, Skeleton } from "@/components/ui";
import { StatusBadge } from "@/components/agent/parts";
import { Hero } from "@/components/ui/Layout";
import { LedReadout } from "@/components/ui/Led";
import { blocksLeft } from "@/lib/format";
import { AgentCtx } from "@/components/agent/AgentContext";

export default function AgentLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const { owner } = useOwner();
  const { data, error, refresh } = usePoll(() => api.agent(id), 3_000, id);
  useOnEvent((e) => {
    if (e.agentId?.toLowerCase() === id.toLowerCase() && e.type !== "heartbeat") refresh();
  });
  const isOwner = !!(owner && data && owner.ownerKeyHash.toLowerCase() === data.ownerKeyHash.toLowerCase());
  const tab = (href: string, label: string) => (
    <Link href={href} aria-current={path === href ? "page" : undefined}>
      {label}
    </Link>
  );

  if (error && !data) return <LoadError error={error} retry={refresh} />;
  const left = data ? blocksLeft(data.leaseUntil, data.tip) : 0;
  const status = !data || data.paused || !data.alive ? "off" : left <= Math.ceil(Number(data.leaseBlocks) / 4) ? "blink" : "on";
  return (
    <AgentCtx.Provider value={{ agent: data, refresh, isOwner }}>
      <div className="stack-l">
        {data ? (
          <Hero
            title={data.name}
            sub={`Epoch ${data.epoch} on ${data.holderRole}.`}
            side={
              <div className="readouts">
                <LedReadout text={data.holderRole.replace(/^HOST_/, "")} strip="HOLDER" status={status} density={2} ariaLabel={`Holder ${data.holderRole}`} />
                <LedReadout text={data.paused ? "0" : String(Math.max(0, left))} strip="LEASE" status={status} width={2} ariaLabel={`${Math.max(0, left)} blocks left`} />
              </div>
            }
          >
            <div className="row" style={{ marginTop: 24, gap: 20 }}>
              <StatusBadge agent={data} />
              <span className="small muted">{data.profile} profile</span>
              {isOwner ? <Badge tone="signal" plain>Yours</Badge> : <span className="small dim">Other owner</span>}
              <Hash value={data.agentId} head={10} tail={8} />
            </div>
          </Hero>
        ) : (
          <Skeleton h={160} />
        )}
        <nav className="tabs" aria-label="Agent">
          {tab(`/agents/${id}`, "Overview")}
          {tab(`/agents/${id}/memory`, "Memory")}
          {tab(`/agents/${id}/timeline`, "Timeline")}
        </nav>
      </div>
      {children}
    </AgentCtx.Provider>
  );
}
