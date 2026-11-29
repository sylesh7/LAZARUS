import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// EVIDENCE_FILE is resolved from the environment at import time, so the home
// must be redirected BEFORE @lazarus/core/log is loaded. The variable is
// LAZARUS_HOME (env.ts:50) — an earlier draft of this test used LZ_HOME, which
// is not read, so it appended its fixtures to the REAL evidence pack. A test
// that writes fabricated transactions into the submission artifact is worse
// than no test, so it asserts the redirect took effect before writing anything.
const home = mkdtempSync(join(tmpdir(), "lz-ev-"));
process.env.LAZARUS_HOME = home;
const { evidence } = await import("../src/log.js");
const { EVIDENCE_FILE } = await import("../src/env.js");

if (!EVIDENCE_FILE.startsWith(home)) {
  throw new Error(`refusing to run: EVIDENCE_FILE is ${EVIDENCE_FILE}, not under the temp home ${home}`);
}

const lines = () =>
  readFileSync(EVIDENCE_FILE, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));

describe("evidence() record shape (D23)", () => {
  it("a caller's `kind` field cannot shadow the evidence kind", () => {
    // reports.ts really did this: evidence("incident-report", tx, { kind })
    // with `kind` being the REPORT kind. Every incident report was filed as
    // "resurrection", so the p34 gate could never find one and the evidence
    // pack misreported its own contents.
    evidence("incident-report", "0x" + "ab".repeat(32), { kind: "resurrection", hash: "0xdead" });
    const e = lines().at(-1)!;
    expect(e.kind).toBe("incident-report");
    expect(e.hash).toBe("0xdead");
  });

  it("no caller field can shadow t, txHash or url either", () => {
    const tx = "0x" + "cd".repeat(32);
    evidence("batch-submit", tx, { t: "not-a-time", txHash: "0xwrong", url: "http://evil" });
    const e = lines().at(-1)!;
    expect(e.txHash).toBe(tx);
    expect(e.t).not.toBe("not-a-time");
    expect(e.url).toContain(tx.slice(2, 10));
  });

  it("still writes ordinary fields through", () => {
    evidence("role-pay", "ABC123", { from: "OPERATOR", to: "HOST_A", qor: "15" });
    const e = lines().at(-1)!;
    expect(e.kind).toBe("role-pay");
    expect(e.from).toBe("OPERATOR");
    expect(e.qor).toBe("15");
  });
});
