// Rendered for any URL that matches neither route group: (site) or (app).
// It is the landing page's own 404 with the landing chrome, so it keeps that look.
import type { Metadata } from "next";
import {
  Button as NotFoundButton,
  CtaBanner as NotFoundCta,
  DotGlow,
  LocaleProvider,
  LucideIcon as NotFoundIcon,
  MobileMenuState,
  TopNavState,
} from "@/components/client";
import Header from "@/components/layout/Header";
import BottomNavigation from "@/components/layout/BottomNavigation";
import FooterEdge from "@/components/layout/FooterEdge";
import Footer from "@/components/layout/Footer";

import "@/styles/01-0_noic8_4ef74.css";
import "@/styles/02-3tbnd9ipegb84.css";
import "@/styles/03-0d0l5bzf5pymh.css";
import "@/styles/04-2zy3c1nfx9p1b.css";
import "@/styles/05-2vns8-lmufu7n.css";

export const metadata: Metadata = {
  title: "Page not found | LAZARUS",
  description: "This page does not exist.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className="_96V-Rq_variable">
      <body>
        <LocaleProvider urlLocale="en">
          <MobileMenuState>
            <TopNavState>
              <Header />
              <BottomNavigation />
              <main>
                <section className="section y-align-center min-height-screen">
                  <div className="container">
                    <div className="row-layout y-align-center gap-40 p-64 bg-dark radius-l text-align-center max-width-narrow mx-auto">
                      <span
                        className="icon-xl icon-wrap text-color-accent"
                        aria-hidden="true"
                      >
                        <span className="icon-glow" />
                        <NotFoundIcon
                          icon={{
                            name: "search-x",
                            size: 24,
                            node: [
                              ["path", { d: "m13.5 8.5-5 5", key: "1cs55j" }],
                              ["path", { d: "m8.5 8.5 5 5", key: "a8mexj" }],
                              [
                                "circle",
                                { cx: "11", cy: "11", r: "8", key: "4ej97u" },
                              ],
                              ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }],
                            ],
                          }}
                        />
                      </span>
                      <div className="row-layout gap-16">
                        <h1 className="text-h3 m-0">
                          {"Sorry, we couldn't find what you're looking for"}
                        </h1>
                        <p>
                          {
                            "It looks like the page you're trying to load doesn't exist."
                          }
                        </p>
                      </div>
                      <NotFoundButton href="/">Homepage</NotFoundButton>
                    </div>
                  </div>
                </section>
                <NotFoundCta
                  title="Looking for a proof?"
                  description="The live agent, its rollup batches and every transaction behind them are in the app."
                  ctaLabel="Open the app"
                />
              </main>
            </TopNavState>
          </MobileMenuState>
          <FooterEdge />
          <Footer />
          <DotGlow />
        </LocaleProvider>
      </body>
    </html>
  );
}
