"use client";
import type { AgentDetail } from "@/lib/types";
import { Badge } from "@/components/ui";
import { hostTone } from "@/lib/status";
import { qor, short } from "@/lib/format";

export function HostTable({ agent }: { agent: AgentDetail }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Host</th>
            <th>State</th>
            <th className="num">Rank</th>
            <th className="num">Bond</th>
            <th>Address</th>
          </tr>
        </thead>
        <tbody>
          {agent.hosts.map((h) => (
            <tr key={h.role}>
              <td className="mono">{h.role}</td>
              <td>
                <Badge tone={hostTone(h.state, h.slashed)}>{h.slashed ? "Slashed" : h.state.charAt(0) + h.state.slice(1).toLowerCase()}</Badge>
              </td>
              <td className="num mono">{h.rank < 0 ? "—" : h.rank}</td>
              <td className="num">{qor(h.bond, 1)}</td>
              <td className="mono xs dim">{short(h.evm, 8, 6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
