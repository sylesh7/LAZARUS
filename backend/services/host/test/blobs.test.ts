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

  it("remove() shreds a blob and is a no-op for one that is not here (P29)", () => {
    const s = new BlobStore(mkdtempSync(join(tmpdir(), "lz-")));
    const c = s.put(new TextEncoder().encode("ciphertext"));
    s.remove(c.toUpperCase().replace("0X", "0x")); // commits arrive from the feed in either case
    expect(s.has(c)).toBe(false);
    expect(s.get(c)).toBeUndefined();
    expect(() => s.remove(c)).not.toThrow(); // a shred that already happened must not fail the loop
  });

  it("refuses a commit that is not a 32-byte hex digest", () => {
    const s = new BlobStore(mkdtempSync(join(tmpdir(), "lz-")));
    expect(() => s.remove("../../etc/passwd")).toThrow(/bad commit/);
  });
});
