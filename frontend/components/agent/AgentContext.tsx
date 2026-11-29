"use client";
import { createContext, useContext } from "react";
import type { AgentDetail } from "@/lib/types";

export type AgentCtxValue = { agent?: AgentDetail; refresh: () => void; isOwner: boolean };
export const AgentCtx = createContext<AgentCtxValue>({ refresh: () => {}, isOwner: false });
export const useAgent = () => useContext(AgentCtx);
