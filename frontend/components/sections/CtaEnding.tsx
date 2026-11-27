import { CtaBanner } from "@/components/client";

export default function CtaEnding() {
  return (
    <CtaBanner
      title="Your working prototype is 7 days away."
      description="It needs a working prototype in 7 days. That's what we deliver."
      ctaLabel="Learn More"
      lines={[
        { lines: ["Bring us the idea.", "We bring the team."] },
        { lines: ["Start this week.", "Skip the planning phase."] },
      ]}
      tunnel={true}
    />
  );
}
