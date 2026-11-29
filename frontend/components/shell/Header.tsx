"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApiOnline, useConfig } from "@/hooks/useConfig";
import { useOwner } from "@/hooks/useOwner";
import { Badge } from "@/components/ui";
import { Logo } from "@/components/client";
import { MOCK } from "@/mock"; // MOCK: remove with the mock/ folder

export function Header() {
  const cfg = useConfig();
  const online = useApiOnline();
  const { owner } = useOwner();
  // like the landing's top nav: slides away while scrolling down, comes back on the way up
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setAway(y > 120 && y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className="header" data-away={away || undefined}>
      <div className="inner">
        {/* the landing logo: the LED "L" mark with LAZARUS, linking to the landing page */}
        <Logo />
        <div className="status">
          {MOCK && <Badge tone="warn" title="NEXT_PUBLIC_LZ_MOCK=1: every value on screen comes from mock/, not the API">Mock data</Badge>}
          {online === false && <Badge tone="bad">API offline</Badge>}
          {online && cfg && (
            <Badge tone="info" title={`EVM chain ${cfg.evmChainId}`}>
              {cfg.chainId}
            </Badge>
          )}
          <Link href="/owner" className="btn sm ghost">
            {owner ? owner.name : "Set up owner"}
          </Link>
        </div>
      </div>
    </header>
  );
}
