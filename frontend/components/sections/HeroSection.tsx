import { Hero } from "@/components/client";

export default function HeroSection() {
  return (
    <Hero
      title={["The continuity", "protocol for AI agents that"]}
      accent="survive their host."
      statements={[
        { lines: ["When a host dies,", "the agent comes back on another."] },
        {
          lines: ["Its wallet key is split 3-of-5.", "Never whole at rest."],
        },
        {
          lines: ["Every takeover needs three", "ML-DSA-87 host signatures."],
        },
        {
          lines: ["Settled on lazarus-1,", "a QoreChain qledger-v1 rollup."],
          muted: true,
        },
      ]}
    />
  );
}
