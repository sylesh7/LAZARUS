import Image from "next/image";
import { MediaCard } from "@/components/client";

export default function CaseStudies() {
  return (
    <section id="case-studies" className="section">
      <div className="container">
        <div className="pb-128">
          <div className="row-layout mb-64 absj9q_root ">
            <h2 className="absj9q_title">
              What happens when a host fails?{" "}
              <span className="text-color-secondary display-block">
                Another one takes over.
              </span>
            </h2>
            <p className="text-body-l">
              {
                "Each card is one part of the protocol and the check that proves it."
              }
            </p>
          </div>
        </div>
        <div className="row-layout gap-200">
          <div key="0" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="The holder stops renewing its lease. A backup collects three key shares, rebuilds the wallet in memory and continues the task."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back"
                thumb={{
                  data: {
                    brand: {
                      accent: "#2f7fd6",
                      ink: "#10294d",
                      soft: "#d6e6f8",
                      surface: "#f2f7fc",
                    },
                    headline: {
                      value: "3",
                      label: "shares",
                      context: "rebuild the wallet key",
                    },
                    stats: [{ value: "3", label: "host approvals" }, { value: "1", label: "new holder per epoch" }],
                    highlights: ["Lease expired", "Shares opened", "Task resumed"],
                    trend: { direction: "up", from: "HOST_A", to: "HOST_B" },
                    product: {
                      name: "Resurrection",
                      icon: "shield",
                      screen: "Agent back online",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-resurrection.webp",
                    width: 412,
                    height: 160,
                  },
                  alt: "Resurrection",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="LazarusControl is the fencing authority: one epoch, one holder. The first valid takeover wins; any other reverts."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol"
                thumb={{
                  data: {
                    brand: {
                      accent: "#e2231a",
                      ink: "#1f1d1c",
                      soft: "#f9e1df",
                      surface: "#fbf8f6",
                    },
                    headline: {
                      value: "1",
                      label: "holder",
                      context: "per epoch, on chain",
                    },
                    stats: [{ value: "4,627 B", label: "ML-DSA-87 signature" }, { value: "2,592 B", label: "host public key" }],
                    highlights: ["recordTakeover", "reportEquivocation", "retire"],
                    trend: { direction: "up", from: "Epoch 1", to: "Epoch 2" },
                    product: {
                      name: "LazarusControl",
                      icon: "shield",
                      screen: "Takeover recorded",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-lazaruscontrol.webp",
                    width: 479,
                    height: 160,
                  },
                  alt: "LazarusControl",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
          <div key="1" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="The wallet key never sits whole at rest. A 32-byte seed is split 3-of-5 and each share is sealed to one host with ML-KEM-1024."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/shards.ts"
                thumb={{
                  data: {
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
                    stats: [{ value: "33 B", label: "per share" }, { value: "1", label: "host per sealed share" }],
                    highlights: ["Shamir", "QoreSeal", "ML-KEM-1024"],
                    trend: { direction: "down", from: "5 shares", to: "3 needed" },
                    product: {
                      name: "Key shares",
                      icon: "check",
                      screen: "Seed rebuilt in memory",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-key-shares.webp",
                    width: 352,
                    height: 160,
                  },
                  alt: "Key shares",
                }}
                aspectRatio="16 / 9"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  {"If something in this document disagrees with what the chain returns, the chain wins: stop, note it, fix the code, continue."}
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/lazarus/avatar-backend.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="LAZARUS"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Build rule 4
                    </div>
                    <div className="text-color-secondary">
                      {"LAZARUS backend document"}
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>
          </div>
          <div key="2" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="Five hosts per agent: five independent processes with five independent keys, each with a proven ML-DSA-87 key on chain."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#3-architecture"
                thumb={{
                  data: {
                    brand: {
                      accent: "#e8b130",
                      ink: "#2c433c",
                      soft: "#dbe6e1",
                      surface: "#f2f5f3",
                      onAccent: "#1f2f2a",
                    },
                    headline: {
                      value: "5",
                      label: "hosts",
                      context: "five processes, five keys",
                    },
                    stats: [{ value: "3", label: "approvals for a takeover" }, { value: "1", label: "holder at a time" }],
                    highlights: ["Heartbeats", "Checkpoints", "Approvals"],
                    trend: { direction: "up", from: "Backup", to: "Holder" },
                    product: {
                      name: "Five hosts",
                      icon: "calendar",
                      screen: "Lease rota",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-hosts.webp",
                    width: 329,
                    height: 160,
                  },
                  alt: "Five hosts",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="lazarus-1 is the agent's control plane: heartbeats, checkpoints, key shares and approvals, all ordered by QoreChain."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/feed.ts"
                thumb={{
                  data: {
                    brand: {
                      accent: "#1ccbb0",
                      ink: "#13235b",
                      soft: "#c6ebe3",
                      surface: "#f1f8f6",
                    },
                    headline: {
                      value: "1 h",
                      label: "challenge window",
                      context: "3,600 s on testnet",
                    },
                    stats: [{ value: "6 KiB", label: "max post" }, { value: "1–64", label: "entries per batch" }],
                    highlights: ["qledger-v1", "Based", "Optimistic"],
                    trend: { direction: "up", from: "Inbox", to: "Finalized" },
                    product: {
                      name: "lazarus-1",
                      icon: "bolt",
                      screen: "Batch anchored",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-lazarus-1.webp",
                    width: 294,
                    height: 160,
                  },
                  alt: "lazarus-1",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
          <div key="3" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="Every batch carries the creator's ML-DSA-87 anchor. A receipt verifies against chain state; flip one character and it is rejected."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/packages/core/src/receipts.ts"
                thumb={{
                  data: {
                    brand: {
                      accent: "#1f40e0",
                      ink: "#141b3f",
                      soft: "#dfe3fb",
                      surface: "#f5f6fe",
                    },
                    headline: {
                      value: "2",
                      label: "roots re-checked",
                      context: "state and withdrawals",
                    },
                    stats: [{ value: "1", label: "anchor signature per batch" }, { value: "1", label: "flipped character rejects it" }],
                    highlights: ["Anchor", "Receipt", "Verify"],
                    trend: { direction: "up", from: "Submitted", to: "Verified" },
                    product: {
                      name: "Receipts",
                      icon: "chat",
                      screen: "Receipt verified",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-receipts.webp",
                    width: 288,
                    height: 160,
                  },
                  alt: "Receipts",
                }}
                aspectRatio="16 / 9"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  {"Five hosts on two machines are five independent processes with five independent keys. Do not claim five machines."}
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/lazarus/avatar-backend.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="LAZARUS"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Topology note
                    </div>
                    <div className="text-color-secondary">
                      {"LAZARUS backend document"}
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>
          </div>
          <div key="4" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-s _2oOw3W_start "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="A watchtower re-executes every batch. A wrong one is challenged and the submitter's 1,000 QOR bond is slashed."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#part-d--watchtower-p26--p27"
                thumb={{
                  data: {
                    brand: {
                      accent: "#0a78f0",
                      ink: "#0d1b33",
                      soft: "#d8e9fd",
                      surface: "#f4f8fe",
                    },
                    headline: {
                      value: "1,000",
                      label: "QOR slashed",
                      context: "half burned, half to the challenger",
                    },
                    stats: [{ value: "500", label: "QOR to the challenger" }, { value: "500", label: "QOR burned" }],
                    highlights: ["Re-execute", "Challenge", "Slash"],
                    trend: { direction: "down", from: "Bad batch", to: "Rejected" },
                    product: {
                      name: "Watchtower",
                      icon: "shield",
                      screen: "Fraud proof upheld",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-watchtower.webp",
                    width: 394,
                    height: 160,
                  },
                  alt: "Watchtower",
                }}
                aspectRatio="4 / 3"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-l _2oOw3W_end "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="Two different heartbeats signed by one host for the same epoch and sequence prove a clone. That host's bond is slashed."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol#L251"
                thumb={{
                  data: {
                    brand: {
                      accent: "#6a2cf5",
                      ink: "#17132b",
                      soft: "#ece6fe",
                      surface: "#faf8ff",
                    },
                    headline: {
                      value: "2",
                      label: "heartbeats",
                      context: "same epoch, same sequence",
                    },
                    stats: [{ value: "50%", label: "of the bond to the reporter" }, { value: "50%", label: "burned" }],
                    highlights: ["Same epoch", "Same seq", "Different digest"],
                    trend: { direction: "down", from: "Clone", to: "Slashed" },
                    product: {
                      name: "Equivocation",
                      icon: "bolt",
                      screen: "Host slashed",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-equivocation.webp",
                    width: 417,
                    height: 160,
                  },
                  alt: "Equivocation",
                }}
                aspectRatio="3 / 4"
              />
            </div>
          </div>
          <div key="5" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start _2oOw3W_centered"
              style={{ "--span": 3 }}
            >
              <figure className="row-layout m-0 gap-24 pl-24 line-left">
                <blockquote className="text-body text-color-heading m-0 B-45UG_ruleQuote">
                  {"A heartbeat that lands after expiry never revives a dead lease."}
                </blockquote>
                <figcaption className="y-align-center text-align-left gap-12 text-body-s">
                  <span className="radius-pill flex-none overflow-hidden border-default B-45UG_avatar ">
                    <Image
                      src={{
                        src: "/images/lazarus/avatar-backend.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="LAZARUS"
                      sizes="32px"
                      className="display-block width-100 height-auto aspect-ratio-square object-fit-cover B-45UG_photo"
                    />
                  </span>
                  <div>
                    <div className="text-color-heading font-weight-heading">
                      Lease rule 1
                    </div>
                    <div className="text-color-secondary">
                      {"Interface Control Document §6.5"}
                    </div>
                  </div>
                </figcaption>
              </figure>
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 8 }}
            >
              <MediaCard
                title="Memory is checkpointed and encrypted under epoch keys. Surgical Rewind removes what a tainted source touched, with owner approval."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-28--surgical-rewind-provenance-taint-owner-approved"
                thumb={{
                  data: {
                    brand: {
                      accent: "#7a1cf0",
                      ink: "#17152e",
                      soft: "#ebe0fd",
                      surface: "#faf7ff",
                    },
                    headline: {
                      value: "1",
                      label: "owner approval",
                      context: "per rewind",
                    },
                    stats: [{ value: "3", label: "hosts per memory key post" }, { value: "1", label: "checkpoint chain" }],
                    highlights: ["Checkpoint", "Rewind", "Forget"],
                    trend: { direction: "down", from: "Tainted", to: "Clean" },
                    product: {
                      name: "Memory vault",
                      icon: "check",
                      screen: "Surgical Rewind",
                    },
                  },
                  type: "ui",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-memory.webp",
                    width: 436,
                    height: 160,
                  },
                  alt: "Memory vault",
                }}
                aspectRatio="16 / 9"
              />
            </div>
          </div>
          <div key="6" className="parallax-trigger display-grid _2oOw3W_root">
            <div
              key="0"
              className="parallax parallax-l _2oOw3W_start "
              style={{ "--span": 5 }}
            >
              <MediaCard
                title="L2 to L1 withdrawals are paid only from finalized batches. A restart never pays the same withdrawal twice."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src/withdrawals.ts"
                thumb={{
                  data: {
                    brand: {
                      accent: "#3dbb7f",
                      ink: "#0b0f2e",
                      soft: "#d6f3e3",
                      surface: "#f4fbf7",
                      onAccent: "#0b0f2e",
                    },
                    headline: {
                      value: "1 h",
                      label: "to finality",
                      context: "then paid on L1",
                    },
                    stats: [{ value: "1 QOR", label: "minimum deposit" }, { value: "10 uqor", label: "per posted byte" }],
                    highlights: ["Deposit", "Transfer", "Withdraw"],
                    trend: { direction: "up", from: "L2", to: "L1" },
                    product: {
                      name: "Withdrawals",
                      icon: "cart",
                      screen: "Withdrawal paid",
                    },
                  },
                  type: "bento",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-withdrawals.webp",
                    width: 395,
                    height: 160,
                  },
                  alt: "Withdrawals",
                }}
                aspectRatio="3 / 4"
              />
            </div>
            <div
              key="1"
              className="parallax parallax-s _2oOw3W_end "
              style={{ "--span": 6 }}
            >
              <MediaCard
                title="The owner approves with Touch ID, which unlocks an ML-DSA-87 owner key in the browser. Voice can answer, never act."
                href="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-30--owner-control-api-passkey-touch-id--ml-dsa-87-owner-key"
                thumb={{
                  data: {
                    brand: {
                      accent: "#f2a930",
                      ink: "#0a1d36",
                      soft: "#fcecd2",
                      surface: "#fdf9f2",
                      onAccent: "#0a1d36",
                    },
                    headline: {
                      value: "2",
                      label: "factors",
                      context: "passkey and ML-DSA-87",
                    },
                    stats: [{ value: "0", label: "secrets stored in the browser" }, { value: "1", label: "signature per approval" }],
                    highlights: ["Pause", "Resume", "Withdraw"],
                    trend: { direction: "up", from: "Request", to: "Approved" },
                    product: {
                      name: "Owner key",
                      icon: "calendar",
                      screen: "Approve with Touch ID",
                    },
                  },
                  type: "graph",
                }}
                logo={{
                  src: {
                    src: "/images/lazarus/wm-owner.webp",
                    width: 338,
                    height: 160,
                  },
                  alt: "Owner key",
                }}
                aspectRatio="4 / 3"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
