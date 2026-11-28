import { join } from "node:path";
import { HOME, HOST_ROLES, readJson, writeJson, type HostRole } from "./env.js";

export const PEERS_FILE = join(HOME, "hosts.json");
export type Peers = Record<HostRole, { url: string; port: number }>;

export function defaultPeers(): Peers {
  const out = {} as Peers;
  HOST_ROLES.forEach((r, i) => (out[r] = { url: `http://127.0.0.1:${7101 + i}`, port: 7101 + i }));
  return out;
}

export function loadPeers(): Peers {
  const p = readJson<Peers | null>(PEERS_FILE, null);
  if (!p) throw new Error(`no ${PEERS_FILE}; run: pnpm hosts:init`);
  return p;
}

export const savePeers = (p: Peers) => writeJson(PEERS_FILE, p);

/** Shared secret between our own hosts for blob replication (blobs are ciphertext anyway). */
export function peerToken(): string {
  const t = process.env.LZ_PEER_TOKEN;
  if (!t || t.length < 16) throw new Error("set LZ_PEER_TOKEN (≥ 16 chars, same on every host): openssl rand -hex 16");
  return t;
}
