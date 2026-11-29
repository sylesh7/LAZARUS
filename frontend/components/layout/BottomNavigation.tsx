import { BottomNav } from "@/components/client";

export default function BottomNavigation() {
  return (
    <BottomNav
      nav={{
        label: "Main",
        home: { label: "Home", href: "/" },
        menus: [
          {
            id: "services",
            label: "Protocol",
            links: [
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back",
                title: "Resurrection",
                description:
                  "The holder's lease expires; a backup rebuilds the wallet key from three shares and continues the task.",
                visual: { glyph: "heart" },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol",
                title: "Fencing",
                description:
                  "LazarusControl keeps one epoch and one holder per agent. Takeovers need three ML-DSA-87 host approvals.",
                visual: { glyph: "umbrella" },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src",
                title: "Settlement",
                description:
                  "Inbox posts on lazarus-1 become anchored batches, receipts and L1 withdrawals.",
                visual: { glyph: "blocks" },
              },
            ],
            all: { label: "How it works", href: "#services" },
          },
          {
            id: "case-studies",
            label: "Proofs",
            links: [
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back",
                title: "Resurrection",
                description:
                  "The holder stops renewing its lease. A backup collects three key shares, rebuilds the wallet in memory and continues the task.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#12a87a",
                      ink: "#0c2118",
                      soft: "#d4efe5",
                      surface: "#f3faf7",
                    },
                    headline: {
                      value: "3",
                      label: "shares",
                      context: "rebuild the wallet key",
                    },
                    stats: [
                      { value: "3", label: "host approvals" },
                      { value: "1", label: "new holder per epoch" },
                    ],
                    highlights: ["Lease expired", "Shares opened", "Task resumed"],
                    trend: { direction: "up", from: "HOST_A", to: "HOST_B" },
                    product: {
                      name: "Resurrection",
                      icon: "shield",
                      screen: "Agent back online",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-resurrection.webp",
                  alt: "Resurrection",
                  width: 412,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol",
                title: "LazarusControl",
                description:
                  "LazarusControl is the fencing authority: one epoch, one holder. The first valid takeover wins; any other reverts.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#2f7fd6",
                      ink: "#10294d",
                      soft: "#d6e6f8",
                      surface: "#f2f7fc",
                    },
                    headline: {
                      value: "1",
                      label: "holder",
                      context: "per epoch, on chain",
                    },
                    stats: [
                      { value: "4,627 B", label: "ML-DSA-87 signature" },
                      { value: "2,592 B", label: "host public key" },
                    ],
                    highlights: ["recordTakeover", "reportEquivocation", "retire"],
                    trend: { direction: "up", from: "Epoch 1", to: "Epoch 2" },
                    product: {
                      name: "LazarusControl",
                      icon: "shield",
                      screen: "Takeover recorded",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-lazaruscontrol.webp",
                  alt: "LazarusControl",
                  width: 479,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/shards.ts",
                title: "Key shares",
                description:
                  "The wallet key never sits whole at rest. A 32-byte seed is split 3-of-5 and each share is sealed to one host with ML-KEM-1024.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#1f4fd8",
                      ink: "#0f1d44",
                      soft: "#dce4fa",
                      surface: "#f5f7fe",
                    },
                    headline: {
                      value: "5 → 3",
                      label: "shares",
                      context: "any three rebuild the key",
                    },
                    stats: [
                      { value: "33 B", label: "per share" },
                      { value: "1", label: "host per sealed share" },
                    ],
                    highlights: ["Shamir", "QoreSeal", "ML-KEM-1024"],
                    trend: { direction: "down", from: "5 shares", to: "3 needed" },
                    product: {
                      name: "Key shares",
                      icon: "check",
                      screen: "Seed rebuilt in memory",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-key-shares.webp",
                  alt: "Key shares",
                  width: 352,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/feed.ts",
                title: "lazarus-1",
                description:
                  "lazarus-1 is the agent's control plane: heartbeats, checkpoints, key shares and approvals, all ordered by QoreChain.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#6a2cf5",
                      ink: "#17132b",
                      soft: "#ece6fe",
                      surface: "#faf8ff",
                    },
                    headline: {
                      value: "1 h",
                      label: "challenge window",
                      context: "3,600 s on testnet",
                    },
                    stats: [
                      { value: "6 KiB", label: "max post" },
                      { value: "1–64", label: "entries per batch" },
                    ],
                    highlights: ["qledger-v1", "Based", "Optimistic"],
                    trend: { direction: "up", from: "Inbox", to: "Finalized" },
                    product: {
                      name: "lazarus-1",
                      icon: "bolt",
                      screen: "Batch anchored",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-lazarus-1.webp",
                  alt: "lazarus-1",
                  width: 294,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/receipts.ts",
                title: "Receipts",
                description:
                  "Every batch carries the creator's ML-DSA-87 anchor. A receipt verifies against chain state; flip one character and it is rejected.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#0a78f0",
                      ink: "#0d1b33",
                      soft: "#d8e9fd",
                      surface: "#f4f8fe",
                    },
                    headline: {
                      value: "2",
                      label: "roots re-checked",
                      context: "state and withdrawals",
                    },
                    stats: [
                      { value: "1", label: "anchor signature per batch" },
                      { value: "1", label: "flipped character rejects it" },
                    ],
                    highlights: ["Anchor", "Receipt", "Verify"],
                    trend: { direction: "up", from: "Submitted", to: "Verified" },
                    product: {
                      name: "Receipts",
                      icon: "chat",
                      screen: "Receipt verified",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-receipts.webp",
                  alt: "Receipts",
                  width: 288,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#part-d--watchtower-p26--p27",
                title: "Watchtower",
                description:
                  "A watchtower re-executes every batch. A wrong one is challenged and the submitter's 1,000 QOR bond is slashed.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#f2a930",
                      ink: "#0a1d36",
                      soft: "#fcecd2",
                      surface: "#fdf9f2",
                      onAccent: "#0a1d36",
                    },
                    headline: {
                      value: "1,000",
                      label: "QOR slashed",
                      context: "half burned, half to the challenger",
                    },
                    stats: [
                      { value: "500", label: "QOR to the challenger" },
                      { value: "500", label: "QOR burned" },
                    ],
                    highlights: ["Re-execute", "Challenge", "Slash"],
                    trend: { direction: "down", from: "Bad batch", to: "Rejected" },
                    product: {
                      name: "Watchtower",
                      icon: "shield",
                      screen: "Fraud proof upheld",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-watchtower.webp",
                  alt: "Watchtower",
                  width: 394,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol#L251",
                title: "Equivocation",
                description:
                  "Two different heartbeats signed by one host for the same epoch and sequence prove a clone. That host's bond is slashed.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#1ccbb0",
                      ink: "#13235b",
                      soft: "#c6ebe3",
                      surface: "#f1f8f6",
                    },
                    headline: {
                      value: "2",
                      label: "heartbeats",
                      context: "same epoch, same sequence",
                    },
                    stats: [
                      { value: "50%", label: "of the bond to the reporter" },
                      { value: "50%", label: "burned" },
                    ],
                    highlights: ["Same epoch", "Same seq", "Different digest"],
                    trend: { direction: "down", from: "Clone", to: "Slashed" },
                    product: {
                      name: "Equivocation",
                      icon: "bolt",
                      screen: "Host slashed",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-equivocation.webp",
                  alt: "Equivocation",
                  width: 417,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-28--surgical-rewind-provenance-taint-owner-approved",
                title: "Memory vault",
                description:
                  "Memory is checkpointed and encrypted under epoch keys. Surgical Rewind removes what a tainted source touched, with owner approval.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#3dbb7f",
                      ink: "#0b0f2e",
                      soft: "#d6f3e3",
                      surface: "#f4fbf7",
                      onAccent: "#0b0f2e",
                    },
                    headline: {
                      value: "1",
                      label: "owner approval",
                      context: "per rewind",
                    },
                    stats: [
                      { value: "3", label: "hosts per memory key post" },
                      { value: "1", label: "checkpoint chain" },
                    ],
                    highlights: ["Checkpoint", "Rewind", "Forget"],
                    trend: { direction: "down", from: "Tainted", to: "Clean" },
                    product: {
                      name: "Memory vault",
                      icon: "check",
                      screen: "Surgical Rewind",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-memory.webp",
                  alt: "Memory vault",
                  width: 436,
                  height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/withdrawals.ts",
                title: "Withdrawals",
                description:
                  "L2 to L1 withdrawals are paid only from finalized batches. A restart never pays the same withdrawal twice.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#e8b130",
                      ink: "#2c433c",
                      soft: "#dbe6e1",
                      surface: "#f2f5f3",
                      onAccent: "#1f2f2a",
                    },
                    headline: {
                      value: "1 h",
                      label: "to finality",
                      context: "then paid on L1",
                    },
                    stats: [
                      { value: "1 QOR", label: "minimum deposit" },
                      { value: "10 uqor", label: "per posted byte" },
                    ],
                    highlights: ["Deposit", "Transfer", "Withdraw"],
                    trend: { direction: "up", from: "L2", to: "L1" },
                    product: {
                      name: "Withdrawals",
                      icon: "cart",
                      screen: "Withdrawal paid",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-withdrawals.webp",
                  alt: "Withdrawals",
                width: 395,
                height: 160,
                },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-30--owner-control-api-passkey-touch-id--ml-dsa-87-owner-key",
                title: "Owner key",
                description:
                  "The owner approves with Touch ID, which unlocks an ML-DSA-87 owner key in the browser. Voice can answer, never act.",
                visual: {
                  thumb: {
                    brand: {
                      accent: "#c8231f",
                      ink: "#1c1414",
                      soft: "#f8dedd",
                      surface: "#fcf8f8",
                    },
                    headline: {
                      value: "2",
                      label: "factors",
                      context: "passkey and ML-DSA-87",
                    },
                    stats: [
                      { value: "0", label: "secrets stored in the browser" },
                      { value: "1", label: "signature per approval" },
                    ],
                    highlights: ["Pause", "Resume", "Withdraw"],
                    trend: { direction: "up", from: "Request", to: "Approved" },
                    product: {
                      name: "Owner key",
                      icon: "calendar",
                      screen: "Approve with Touch ID",
                    },
                  },
                },
                logo: {
                  src: "/images/lazarus/wm-owner.webp",
                  alt: "Owner key",
                width: 338,
                height: 160,
                },
              },
            ],
            all: { label: "See all proofs", href: "#case-studies" },
          },
          {
            id: "resources",
            label: "Docs",
            links: [
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/RUNBOOK.md",
                title: "Runbook",
                description: "Accounts, funding, key material and commands.",
                visual: { glyph: "sliders" },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/docs/DEVIATIONS.md",
                title: "Build log",
                description: "Every phase, every gate, every deviation from the plan.",
                visual: { glyph: "kit" },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md",
                title: "Backend build document",
                description: "Wire formats, contract, rollup, hosts and the lease rule.",
                visual: { glyph: "book" },
              },
              {
                href: "https://github.com/sylesh7/LAZARUS/tree/main/frontend",
                title: "Frontend",
                description: "The pages that show the live agent and its proofs.",
                visual: { glyph: "cap" },
              },
            ],
            all: { label: "All docs", href: "https://github.com/sylesh7/LAZARUS/tree/main/backend/docs" },
          },
        ],
        aboutUs: { label: "GitHub", href: "https://github.com/sylesh7/LAZARUS" },
        cta: { label: "Open app" },
        menuButton: { openLabel: "Open menu", closeLabel: "Close menu" },
      }}
    />
  );
}
