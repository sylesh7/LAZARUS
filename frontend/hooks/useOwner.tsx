"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface OwnerRecord {
  ownerId: string;
  name: string;
  ownerKeyHash: string;
  credentialId: string;
  createdAt: string;
}

const KEY = "lazarus.owner.v1";
type Ctx = { owner?: OwnerRecord; ready: boolean; setOwner: (o: OwnerRecord) => void; clear: () => void };
const OwnerCtx = createContext<Ctx>({ ready: false, setOwner: () => {}, clear: () => {} });

function read(): OwnerRecord | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as OwnerRecord) : undefined;
  } catch {
    return undefined;
  }
}

export function OwnerProvider({ children }: { children: ReactNode }) {
  const [owner, set] = useState<OwnerRecord>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    set(read());
    setReady(true);
  }, []);
  const setOwner = (o: OwnerRecord) => {
    set(o);
    try {
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch {
      /* storage blocked: owner lasts for this tab only */
    }
  };
  const clear = () => {
    set(undefined);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  };
  return <OwnerCtx.Provider value={{ owner, ready, setOwner, clear }}>{children}</OwnerCtx.Provider>;
}

export const useOwner = () => useContext(OwnerCtx);
