import { join } from "node:path";
import { readJson, stateDir, writeJson } from "@lazarus/core/env";

export interface OwnerRec {
  ownerId: string;
  name: string;
  pubkey: `0x${string}`; // ML-DSA-87 owner public key (2,592 bytes)
  credential: { id: string; publicKey: `0x${string}`; counter: number; transports?: string[] };
  createdAt: string;
}

const file = () => join(stateDir("api"), "owners.json");
export const owners = () => readJson<OwnerRec[]>(file(), []);
export const saveOwners = (o: OwnerRec[]) => writeJson(file(), o);
export const ownerById = (id: string) => owners().find((o) => o.ownerId === id);
export function updateCounter(ownerId: string, counter: number) {
  saveOwners(owners().map((o) => (o.ownerId === ownerId ? { ...o, credential: { ...o.credential, counter } } : o)));
}
