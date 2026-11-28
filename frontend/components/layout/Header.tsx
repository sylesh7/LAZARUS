import { TopNav } from "@/components/client";

export default function Header() {
  return (
    <TopNav
      content={{
        languageSwitch: {
          label: "Language",
          languages: { en: "English", de: "Deutsch" },
        },
        ratingBadge: {
          href: "https://github.com/sylesh7/LAZARUS",
          label: "Five hosts per agent; any three approve a takeover",
          score: "5",
          count: "hosts per agent",
        },
      }}
    />
  );
}
