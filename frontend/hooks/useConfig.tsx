"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { Config } from "@/lib/types";

type State = { config?: Config; online: boolean | undefined };
const Ctx = createContext<State>({ online: undefined });

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>({ online: undefined });
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const config = await api.config();
        if (alive) setS({ config, online: true });
      } catch {
        if (alive) setS((p) => ({ ...p, online: false }));
        setTimeout(load, 5_000); // retry until the API comes up
      }
    };
    load();
    return () => {
      alive = false;
    };
  }, []);
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}

export const useConfig = () => useContext(Ctx).config;
export const useApiOnline = () => useContext(Ctx).online;
