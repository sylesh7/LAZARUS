import Image from "next/image";
import { StickySteps } from "@/components/client";

export default function Services() {
  return (
    <section id="services" className="section">
      <div className="container">
        <div className="row-layout mb-64 absj9q_root ">
          <h2 className="absj9q_title">What LAZARUS does</h2>
          <p className="text-body-l">
            {
              "An agent runs on one of five hosts. When that host fails, is cloned or is compromised, the protocol moves the agent, its wallet and its memory to another host, and records every step on chain."
            }
          </p>
        </div>
        <StickySteps
          labels={["Resurrection","Fencing","Settlement"]}
          hrefs={[
            "https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back",
            "https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol",
            "https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src",
          ]}
          glyphs={["heart","umbrella","blocks"]}
          steps={[
            <div key="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back">
              <h3>Resurrection</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                {
                  "When the holder stops renewing its lease, the next backup collects three key shares, rebuilds the wallet key in memory only, moves the funds to a fresh wallet, restores the last encrypted checkpoint and continues the task."
                }
              </p>
            </div>,
            <div key="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol">
              <h3>Fencing</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                {
                  "LazarusControl stores each agent's epoch and holder. A takeover needs three host ML-DSA-87 approvals, checked on chain by pqcVerify. Two conflicting heartbeats from one host slash its bond."
                }
              </p>
            </div>,
            <div key="https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src">
              <h3>Settlement</h3>
              <p className="text-body mb-24 text-color-secondary _2kjtXW_description">
                {
                  "Heartbeats, checkpoints, key shares and approvals are posts on lazarus-1. The operator batches them with an ML-DSA-87 anchor; finalized batches yield receipts and pay withdrawals on L1."
                }
              </p>
            </div>,
          ]}
          visuals={[
            <Image
              key="https://github.com/sylesh7/LAZARUS/blob/main/backend/LAZARUS-Backend.md#phase-25--resurrection-live-kill-the-holder-watch-the-agent-come-back"
              src={{
                src: "/images/lazarus/svc-resurrection.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRigAAABXRUJQVlA4IBwAAAAwAQCdASoIAAUAA4BaJZwAA3AA/vN8jax/0IAA",
              }}
              alt="Resurrection: five hosts, the holder's lease expired, three approvals, HOST_B takes over"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
            <Image
              key="https://github.com/sylesh7/LAZARUS/blob/main/backend/contracts/contracts/LazarusControl.sol"
              src={{
                src: "/images/lazarus/svc-fencing.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRiYAAABXRUJQVlA4IBoAAAAwAQCdASoIAAUAA4BaJaQAA3AA/vRSxoAAAA==",
              }}
              alt="Fencing: LazarusControl moves the agent to epoch 2; a second takeover for the same epoch reverts"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
            <Image
              key="https://github.com/sylesh7/LAZARUS/blob/main/backend/services/operator/src"
              src={{
                src: "/images/lazarus/svc-settlement.webp",
                width: 2160,
                height: 1350,
                blurWidth: 8,
                blurHeight: 5,
                blurDataURL:
                  "data:image/webp;base64,UklGRiYAAABXRUJQVlA4IBoAAAAwAQCdASoIAAUAA4BaJaQAA3AA/vQaZ/0IAA==",
              }}
              alt="Settlement: inbox posts become an anchored batch, then a verified receipt and a paid withdrawal"
              sizes="(max-width: 767px) 100vw, 640px"
              className="width-100 height-100 object-fit-cover"
            />,
          ]}
        />
      </div>
    </section>
  );
}
