"use client";
import type { ReactNode } from "react";
import { ConfigProvider } from "@/hooks/useConfig";
import { EventsProvider } from "@/hooks/useEvents";
import { OwnerProvider } from "@/hooks/useOwner";
import { ApprovalProvider } from "@/components/approval/ApprovalProvider";
import { VoiceProvider } from "@/components/voice/VoiceProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider>
      <EventsProvider>
        <OwnerProvider>
          <ApprovalProvider>
            <VoiceProvider>{children}</VoiceProvider>
          </ApprovalProvider>
        </OwnerProvider>
      </EventsProvider>
    </ConfigProvider>
  );
}
