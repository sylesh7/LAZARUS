import { CtaBanner } from "@/components/client";

export default function CtaEnding() {
  return (
    <CtaBanner
      title="Stop the host. The agent comes back."
      description="Same wallet funds, same memory, a new host, and a transaction for every step."
      ctaLabel="Open the live agent"
      lines={[
        { lines: ["Kill the holder.", "A backup takes over."] },
        { lines: ["Same wallet.", "Same memory."] },
      ]}
      tunnel={true}
    />
  );
}
