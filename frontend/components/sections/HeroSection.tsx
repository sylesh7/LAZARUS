import { Hero } from "@/components/client";

export default function HeroSection() {
  return (
    <Hero
      title={["The product", "design studio that builds"]}
      accent="AI-native products."
      statements={[
        { lines: ["In mid-2023 we went all-in on AI.", "Today it pays off."] },
        {
          lines: [
            "What took 18 months now takes 90 days.",
            "A working prototype in 7.",
          ],
        },
        { lines: ["Your design department", "and your sparring partner."] },
        {
          lines: ["A lean senior team.", "A huge network of talent."],
          muted: true,
        },
      ]}
    />
  );
}
