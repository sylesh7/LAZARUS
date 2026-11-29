"use client";
import { useConfig } from "@/hooks/useConfig";
import { Hash } from "./index";

/** A transaction hash linked to the explorer. Cosmos hashes are upper-case, EVM hashes 0x-prefixed. */
export function TxLink({ hash }: { hash: string }) {
  const cfg = useConfig();
  const explorer = cfg?.explorer ?? "https://explore.qore.network";
  const id = /^0x[0-9a-f]{64}$/i.test(hash) ? hash : hash.toUpperCase();
  return <Hash value={hash} href={`${explorer}/tx/${id}`} />;
}

export function BlockLink({ height }: { height: string | number }) {
  const cfg = useConfig();
  const explorer = cfg?.explorer ?? "https://explore.qore.network";
  return (
    <a className="mono small" href={`${explorer}/block/${height}`} target="_blank" rel="noreferrer">
      {Number(height).toLocaleString("en-US")}
    </a>
  );
}
