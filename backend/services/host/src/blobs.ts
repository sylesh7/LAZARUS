import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Hex } from "viem";

/** QoreSeal's ciphertextCommitment is SHA3-256 of the blob (fact: qoreseal batch.d.ts). */
export const commitOf = (blob: Uint8Array): Hex => `0x${createHash("sha3-256").update(blob).digest("hex")}` as Hex;

export class BlobStore {
  constructor(private readonly dir: string) {
    mkdirSync(dir, { recursive: true });
  }
  private path(commit: string) {
    if (!/^0x[0-9a-f]{64}$/.test(commit)) throw new Error("bad commit");
    return join(this.dir, `${commit.slice(2)}.bin`);
  }
  put(blob: Uint8Array): Hex {
    const c = commitOf(blob);
    writeFileSync(this.path(c), blob);
    return c;
  }
  get(commit: string): Uint8Array | undefined {
    const p = this.path(commit.toLowerCase());
    return existsSync(p) ? new Uint8Array(readFileSync(p)) : undefined;
  }
  /** Forget (P29): the blob is gone from this host. The MEMKEY envelope on chain is not. */
  remove(commit: string): void {
    const p = this.path(commit.toLowerCase());
    if (existsSync(p)) unlinkSync(p);
  }
  has(commit: string): boolean {
    return existsSync(this.path(commit.toLowerCase()));
  }
}
