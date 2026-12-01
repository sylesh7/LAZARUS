/** The few places where Windows and Unix genuinely differ. No imports from env.ts (it imports us). */
import { execFileSync } from "node:child_process";
import { chmodSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";

export const IS_WIN = process.platform === "win32";

/** On Windows `pnpm` is a .cmd shim, which Node only runs through a shell. */
export const SHELL = IS_WIN;

/** SIDs that may read a secret besides its owner: SYSTEM and Administrators (root's equivalent). */
const PRIVILEGED = new Set(["SY", "BA", "OW", "S-1-5-18", "S-1-5-32-544", "S-1-3-4"]);

/** Who, other than `me`, an SDDL string lets in. Pure, so it is unit-tested on every platform. */
export function sddlStrangers(sddl: string, me: string): string[] {
  const d = sddl.indexOf("D:");
  if (d < 0) return ["no DACL (everyone)"];
  const sacl = sddl.indexOf("S:(", d);
  const dacl = sddl.slice(d + 2, sacl < 0 ? undefined : sacl);
  if (dacl.startsWith("NO_ACCESS_CONTROL")) return ["null DACL (everyone)"];
  const out: string[] = [];
  for (const m of dacl.matchAll(/\(([^;]*);([^;]*);[^;]*;[^;]*;[^;]*;([^;)]*)[^)]*\)/g)) {
    const [, type, , sid] = m;
    if (type.startsWith("D") || type === "OD") continue; // a deny entry lets nobody in
    if (sid !== me && !PRIVILEGED.has(sid)) out.push(sid);
  }
  return [...new Set(out)];
}

const sys = (exe: string) => join(process.env.SystemRoot ?? "C:\\Windows", "System32", exe);
const powershell = (script: string, env: Record<string, string> = {}) =>
  execFileSync(sys("WindowsPowerShell\\v1.0\\powershell.exe"), ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
    windowsHide: true,
    // A PSModulePath inherited from PowerShell 7 stops Windows PowerShell loading Get-Acl.
    env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toLowerCase() !== "psmodulepath")), ...env },
  }).trim();
const mySid = () => powershell("[Security.Principal.WindowsIdentity]::GetCurrent().User.Value");

const checked = new Set<string>();

/** Throws unless only this user (and the OS administrators) can read `file`. */
export function assertPrivate(file: string): void {
  if (!IS_WIN) {
    if (statSync(file).mode & 0o077) throw new Error(`${file} must be mode 600 (run: chmod 600 ${file})`);
    return;
  }
  if (checked.has(file)) return; // ~1 s per check, and this runs for every role
  const [me, sddl] = powershell(
    "[Security.Principal.WindowsIdentity]::GetCurrent().User.Value; (Get-Acl -LiteralPath $env:LZ_ACL_FILE).Sddl",
    { LZ_ACL_FILE: file },
  ).split(/\r?\n/);
  const strangers = sddlStrangers(sddl ?? "", me);
  if (strangers.length) throw new Error(`${file} can be read by other accounts (${strangers.join(", ")}). Run: pnpm keys:protect`);
  checked.add(file);
}

/** chmod 600, or its Windows equivalent: drop inherited entries and grant only this user. */
export function makePrivate(file: string): void {
  if (!IS_WIN) return chmodSync(file, 0o600);
  const me = mySid();
  // /reset first: /grant:r only replaces entries for the users it names.
  execFileSync(sys("icacls.exe"), [file, "/reset"], { stdio: "ignore", windowsHide: true });
  execFileSync(sys("icacls.exe"), [file, "/inheritance:r", "/grant:r", `*${me}:F`], { stdio: "ignore", windowsHide: true });
  checked.delete(file);
}

/** rename(2) is atomic on Unix; Windows refuses while another process has the target open. Retry briefly. */
export function renameReplace(from: string, to: string): void {
  for (let i = 0; ; i++) {
    try {
      return renameSync(from, to);
    } catch (e: any) {
      if (!IS_WIN || i >= 40 || !["EPERM", "EACCES", "EBUSY"].includes(e?.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}
