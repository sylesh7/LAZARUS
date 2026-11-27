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
                Don’t be dumb.{" "}
                <span className="text-color-secondary display-block">
                  Code name DBD: the strategy behind every project.
                </span>
              </h2>
            </div>
            <div className="column-layout gap-64">
              <article
                key="Double up"
                className="row-layout gap-16 MRNy9G_rule"
              >
                <RuleLetter letter="D" index={0} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Double up</h3>
                  <p className="text-body text-color-secondary">
                    Under promise, over deliver.
                  </p>
                </div>
              </article>
              <article
                key="Break the assumption"
                className="row-layout gap-16 MRNy9G_rule"
              >
                <RuleLetter letter="B" index={1} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Break the assumption</h3>
                  <p className="text-body text-color-secondary">
                    Question everything, every day. Nothing is set in stone.
                  </p>
                </div>
              </article>
              <article key="Drill" className="row-layout gap-16 MRNy9G_rule">
                <RuleLetter letter="D" index={2} />
                <div className="row-layout gap-16">
                  <h3 className="text-h4 m-0">Drill</h3>
                  <p className="text-body text-color-secondary">
                    Always learning. What’s new today is how everyone works a
                    year from now.
                  </p>
                </div>
              </article>
              <div className="row-layout x-align-center gap-24 pl-64 line-left">
                <p className="text-h4 text-color-heading">
                  Founders who ship. A small team that owns the process, from
                  the first word to the live product.
                </p>
                <div className="y-align-center gap-16">
                  <div className="x-align-left MRNy9G_faces">
                    <Image
                      key="/images/team/behrad-mirafshar.webp"
                      src={{
                        src: "/images/team/behrad-mirafshar.webp",
                        width: 1500,
                        height: 1188,
                      }}
                      alt="Portrait of Behrad Mirafshar"
                      sizes="48px"
                      className="flex-none height-auto object-fit-cover aspect-ratio-square radius-pill _3tgTva_root _3tgTva_small"
                    />
                    <Image
                      key="/images/team/jarek-kwolek.webp"
                      src={{
                        src: "/images/team/jarek-kwolek.webp",
                        width: 1500,
                        height: 1188,
                      }}
                      alt="Portrait of Jarek Kwolek"
                      sizes="48px"
                      className="flex-none height-auto object-fit-cover aspect-ratio-square radius-pill _3tgTva_root _3tgTva_small"
                    />
                  </div>
                  <Button href="/about-us" variant="link">
                    More about us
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
