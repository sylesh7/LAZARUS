import Image from "next/image";
import { Button, DarkEdge, RuleLetter } from "@/components/client";

export default function Strategy() {
  return (
    <div className="q_WVRa_root" data-dark-section="">
      <DarkEdge side="top" className="q_WVRa_top" />
      <div className="theme-dark ">
        <section className="section" data-display="ABOUT">
          <div className="container">
            <div className="row-layout mb-64 absj9q_root ">
              <h2 className="absj9q_title">
                Prove it on chain.{" "}
                <span className="text-color-secondary display-block">
                  Code name PQC: the rules behind every component.
                </span>
              </h2>
            </div>
            <div className="column-layout gap-64">
              <article
                key="Post-quantum by default"
                className="row-layout gap-16 MRNy9G_rule"
              >
                <RuleLetter letter="P" index={0} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Post-quantum by default</h3>
                  <p className="text-body text-color-secondary">
                    Host, owner and anchor signatures are ML-DSA-87. Key shares are sealed with ML-KEM-1024.
                  </p>
                </div>
              </article>
              <article
                key="Quorum over trust"
                className="row-layout gap-16 MRNy9G_rule"
              >
                <RuleLetter letter="Q" index={1} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Quorum over trust</h3>
                  <p className="text-body text-color-secondary">
                    No single host can move the agent. A takeover needs three of five approvals.
                  </p>
                </div>
              </article>
              <article key="Chain decides" className="row-layout gap-16 MRNy9G_rule">
                <RuleLetter letter="C" index={2} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Chain decides</h3>
                  <p className="text-body text-color-secondary">
                    If the code and the chain disagree, the chain wins. The first
                    valid takeover is the only one.
                  </p>
                </div>
              </article>
              <div className="row-layout x-align-center gap-24 pl-64 line-left">
                <p className="text-h4 text-color-heading">
                  Two builders: one backend, one frontend, and one fixed interface
                  between them.
                </p>
                <div className="y-align-center gap-16">
                  <div className="x-align-left MRNy9G_faces">
                    <Image
                      key="/images/lazarus/avatar-backend.webp"
                      src={{
                        src: "/images/lazarus/avatar-backend.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="Backend builder"
                      sizes="48px"
                      className="flex-none height-auto object-fit-cover aspect-ratio-square radius-pill _3tgTva_root _3tgTva_small"
                    />
                    <Image
                      key="/images/lazarus/avatar-frontend.webp"
                      src={{
                        src: "/images/lazarus/avatar-frontend.webp",
                        width: 512,
                        height: 512,
                      }}
                      alt="Frontend builder"
                      sizes="48px"
                      className="flex-none height-auto object-fit-cover aspect-ratio-square radius-pill _3tgTva_root _3tgTva_small"
                    />
                  </div>
                  <Button href="https://github.com/sylesh7/LAZARUS" variant="link">
                    Read the build docs
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <DarkEdge side="bottom" className="q_WVRa_bottom" />
    </div>
  );
}
