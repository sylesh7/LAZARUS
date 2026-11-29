import { describe, expect, it } from "vitest";
import { blocksLeft, median, parseQor, qor, short, isQorAddress } from "@/lib/format";

describe("format", () => {
  it("qor is exact", () => {
    expect(qor("5000000")).toBe("5.000 QOR");
    expect(qor("100000")).toBe("0.100 QOR");
    expect(qor("1234567890123")).toBe("1,234,567.890 QOR");
    expect(qor(undefined)).toBe("—");
  });
  it("parseQor round-trips and rejects junk", () => {
    expect(parseQor("1.5")).toBe(1_500_000n);
    expect(parseQor("0.000001")).toBe(1n);
    expect(parseQor("1.0000001")).toBeUndefined();
    expect(parseQor("-1")).toBeUndefined();
    expect(parseQor("abc")).toBeUndefined();
  });
  it("short", () => {
    expect(short("0x1234567890abcdef")).toBe("0x1234…cdef");
    expect(short("0x12")).toBe("0x12");
  });
  it("blocksLeft", () => {
    expect(blocksLeft("110", "100")).toBe(10);
    expect(blocksLeft("100", "103")).toBe(-3);
  });
  it("median", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeUndefined();
  });
  it("qor addresses", () => {
    expect(isQorAddress("qor15yk64u7zc9g9k2yr2wmzeva5qgwxps6yjecvvu")).toBe(true);
    expect(isQorAddress("cosmos15yk64u7zc9g9k2yr2wmzeva5qgwxps6yjecvvu")).toBe(false);
  });
});
