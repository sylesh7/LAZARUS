"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useVoice } from "@/components/voice/VoiceProvider";
import { Logo } from "@/components/client";

const LINKS = [
  { href: "/live", label: "Live" },
  { href: "/agents", label: "Agents" },
  { href: "/rollup", label: "Rollup" },
  { href: "/watchtower", label: "Watchtower" },
  { href: "/evidence", label: "Evidence" },
];

/** The landing's glass dock: the LED mark, the sections, and one orange action. */
export function Dock() {
  const path = usePathname();
  const voice = useVoice();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <nav className="dock" aria-label="Main">
      <Logo label={false} className="home" />
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
      <button type="button" className="voice" data-on={voice.open} onClick={voice.toggle} aria-expanded={voice.open}>
        Voice
      </button>
    </nav>
  );
}
