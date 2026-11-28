import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BlobStore, commitOf } from "../src/blobs.js";

describe("BlobStore", () => {
  it("stores by SHA3-256 commitment and reads back", () => {
    const s = new BlobStore(mkdtempSync(join(tmpdir(), "lz-")));
    const blob = new TextEncoder().encode("ciphertext");
    const c = s.put(blob);
    expect(c).toBe(commitOf(blob));
    expect(s.get(c)).toEqual(blob);
    expect(s.has("0x" + "00".repeat(32))).toBe(false);
  });
});
