"use client";
import { useConfig } from "@/hooks/useConfig";
import { Hash } from "@/components/ui";
import { Logo } from "@/components/client";

/** One hairline row, like the bottom of the landing footer. */
export function Footer() {
  const cfg = useConfig();
  const repo = process.env.NEXT_PUBLIC_LZ_REPO ?? "https://github.com/sylesh7/LAZARUS";
  return (
    <footer className="footer theme-dark">
      <div className="inner">
        <div className="row" style={{ gap: 24 }}>
          <Logo />
          <span>Testnet only. Testnet QOR has no value.</span>
        </div>
        <div className="row" style={{ gap: 24 }}>
          {cfg && (
            <>
              <span>
                Rollup <span className="mono" style={{ color: "var(--text)" }}>{cfg.rollupId}</span>
              </span>
              <span className="row" style={{ gap: 8 }}>
                Control <Hash value={cfg.control} href={`${cfg.explorer}/address/${cfg.control}`} />
              </span>
            </>
          )}
          <a href={repo} target="_blank" rel="noreferrer">
            Source
          </a>
        </div>
      </div>
    </footer>
  );
}
