import type { Metadata } from "next";
import {
  DotGlow,
  LocaleProvider,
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
  title: "LAZARUS | Post-quantum continuity for AI agents",
  description:
    "LAZARUS keeps an AI agent running when its host fails: leases on a QoreChain rollup, ML-DSA-87 takeover quorums, and a wallet key split 3-of-5 across hosts.",
  openGraph: {
    title: "LAZARUS | Post-quantum continuity for AI agents",
    description:
      "LAZARUS keeps an AI agent running when its host fails: leases on a QoreChain rollup, ML-DSA-87 takeover quorums, and a wallet key split 3-of-5 across hosts.",
    siteName: "LAZARUS",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LAZARUS | Post-quantum continuity for AI agents",
    description:
      "LAZARUS keeps an AI agent running when its host fails: leases on a QoreChain rollup, ML-DSA-87 takeover quorums, and a wallet key split 3-of-5 across hosts.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="_96V-Rq_variable">
      <body>
        <LocaleProvider urlLocale="en">
          <MobileMenuState>
            <TopNavState>
              <Header />
              <BottomNavigation />
              {children}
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
