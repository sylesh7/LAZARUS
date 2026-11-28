import { Timeline } from "@/components/client";

export default function TimelineSection() {
  return (
    <Timeline
      title="From a silent host to a running agent."
      label="From lease expiry to resurrection"
      weekLabel="Step"
      steps={[
        {
          week: 0,
          name: "Heartbeat",
          title: "The holder keeps its lease.",
          line: "A signed heartbeat on lazarus-1 every few seconds.",
        },
        {
          week: 1,
          name: "Silence",
          title: "The lease runs out.",
          line: "No heartbeat lands before leaseUntil.",
        },
        {
          week: 3,
          name: "Quorum",
          title: "Three hosts approve.",
          line: "Each approval is an ML-DSA-87 signature.",
        },
        {
          week: 6,
          name: "Resurrection",
          title: "The agent is back.",
          line: "Same funds. Same memory. A new host.",
        },
      ]}
      visuals={{
        message: {
          to: "To",
          recipient: "lazarus-1 inbox",
          prompt:
            "HOST_A, epoch 1: still holding the agent. Lease renewed for 15 blocks from inclusion. Signed with ML-DSA-87.",
          file: "heartbeat.lzr1",
        },
        sent: { title: "Heartbeat posted" },
        shipped: {
          title: "Agent resurrected.",
          href: "https://github.com/sylesh7/LAZARUS",
        },
        app: {
          url: "lazarus.app/live",
          name: "LAZARUS",
          nav: ["Live", "Agents", "Rollup", "Evidence"],
          title: "Back on HOST_B.",
          filter: "Epoch 2 · lazarus-1",
        },
        cards: {
          revenue: {
            label: "Host approvals",
            value: "3 of 5",
            change: "quorum",
            comparison: "verified by pqcVerify",
          },
          growth: {
            label: "Agent wallet (QOR)",
            start: "Checkpoint 1",
            end: "Checkpoint 12",
            months: [
              "C1",
              "C2",
              "C3",
              "C4",
              "C5",
              "C6",
              "C7",
              "C8",
              "C9",
              "C10",
              "C11",
              "C12",
            ],
            values: [
              "1.40 QOR",
              "1.36 QOR",
              "1.31 QOR",
              "1.27 QOR",
              "1.22 QOR",
              "1.18 QOR",
              "1.13 QOR",
              "1.13 QOR",
              "1.08 QOR",
              "1.04 QOR",
              "0.99 QOR",
              "0.95 QOR",
            ],
          },
          markets: {
            label: "Shares released",
            rows: [
              { name: "HOST_C", share: 100, value: "Opened" },
              { name: "HOST_D", share: 100, value: "Opened" },
              { name: "HOST_E", share: 100, value: "Opened" },
            ],
          },
          mix: {
            label: "Memory",
            share: 100,
            value: "100%",
            name: "Restored",
            detail: "Last encrypted checkpoint",
          },
          finding: {
            label: "The takeover",
            before: "Epoch moved to",
            highlight: "2",
            after: "on LazarusControl.",
            note: "The first valid takeover wins.",
          },
          sources: {
            label: "Checks",
            rows: [
              { name: "Approvals verified", value: "3" },
              { name: "Shares combined", value: "3" },
              { name: "Seed matches wallet", value: "Yes" },
            ],
          },
        },
      }}
    />
  );
}
