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
          href: "https://clutch.co/profile/bonanza-studios#highlights",
          label: "Rated 4.9 out of 5 on Clutch from 28 reviews",
          score: "4.9",
          count: "28 reviews",
        },
      }}
    />
  );
}
