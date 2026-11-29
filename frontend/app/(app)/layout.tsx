import type { Metadata, Viewport } from "next";
// The landing page's stylesheets come first: tokens, type scale, utilities and the styles of the
// landing components the app reuses (LED matrix, LED stage and panel, dot glow, logo).
import "@/styles/01-0_noic8_4ef74.css";
import "@/styles/02-3tbnd9ipegb84.css";
import "@/styles/03-0d0l5bzf5pymh.css";
import "@/styles/04-2zy3c1nfx9p1b.css";
import "@/styles/05-2vns8-lmufu7n.css";
import "./globals.css";
import { DotGlow, LocaleProvider } from "@/components/client";
import { Providers } from "@/components/shell/Providers";
import { Header } from "@/components/shell/Header";
import { Dock } from "@/components/shell/Dock";
import { Footer } from "@/components/shell/Footer";

export const metadata: Metadata = {
  title: { default: "LAZARUS", template: "%s · LAZARUS" },
  description: "AI agents that survive losing their machine. Post-quantum, on QoreChain testnet.",
};

export const viewport: Viewport = { themeColor: "#060a08", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="_96V-Rq_variable">
      <body>
        <LocaleProvider urlLocale="en">
          <Providers>
            <Header />
            <main>
              {/* theme-dark: the landing's dark room, with its dot field and the cursor glow DotGlow drives */}
              <div className="theme-dark room">
                <div className="page">{children}</div>
              </div>
            </main>
            <Footer />
            <Dock />
          </Providers>
          <DotGlow />
        </LocaleProvider>
      </body>
    </html>
  );
}
