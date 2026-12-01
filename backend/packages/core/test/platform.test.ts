import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { assertPrivate, IS_WIN, makePrivate, renameReplace, sddlStrangers } from "../src/platform.js";

const ME = "S-1-5-21-1-2-3-1001";
const dir = mkdtempSync(join(tmpdir(), "lz-platform-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("sddlStrangers", () => {
  it("accepts the owner, SYSTEM and Administrators", () => {
    expect(sddlStrangers(`O:${ME}G:${ME}D:PAI(A;;FA;;;${ME})(A;;FA;;;SY)(A;;FA;;;BA)`, ME)).toEqual([]);
  });
  it("names anyone else, including inherited entries", () => {
    expect(sddlStrangers(`O:${ME}D:AI(A;;FA;;;${ME})(A;ID;FR;;;BU)(A;ID;FR;;;WD)`, ME)).toEqual(["BU", "WD"]);
    expect(sddlStrangers(`D:(A;;FR;;;S-1-5-21-9-9-9-1002)`, ME)).toEqual(["S-1-5-21-9-9-9-1002"]);
  });
  it("ignores deny entries and rejects a missing or null DACL", () => {
    expect(sddlStrangers(`D:(D;;FA;;;WD)(A;;FA;;;${ME})`, ME)).toEqual([]);
    expect(sddlStrangers("O:BA", ME)).not.toEqual([]);
    expect(sddlStrangers("D:NO_ACCESS_CONTROL", ME)).not.toEqual([]);
  });
});

describe("private files on this platform", () => {
  it("refuses an exposed file, accepts it once protected, and leaves it readable to us", () => {
    const f = join(dir, "keys with space's.env");
    writeFileSync(f, "x");
    // icacls by well-known SID: S-1-1-0 is Everyone, whatever the Windows language
    if (IS_WIN) execFileSync("icacls", [f, "/grant", "*S-1-1-0:R"], { stdio: "ignore" });
    else execFileSync("chmod", ["644", f]);
    expect(() => assertPrivate(f)).toThrow(IS_WIN ? /keys:protect/ : /mode 600/);
    makePrivate(f);
    expect(() => assertPrivate(f)).not.toThrow();
    expect(readFileSync(f, "utf8")).toBe("x");
  }, 30_000);

  it("replaces an existing file", () => {
    const a = join(dir, "a"), b = join(dir, "b");
    writeFileSync(a, "new");
    writeFileSync(b, "old");
    renameReplace(a, b);
    expect(readFileSync(b, "utf8")).toBe("new");
  });
});
