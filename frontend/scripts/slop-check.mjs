// Fails the build if UI copy contains filler words, emoji, placeholder text or TODOs.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app", "components"];
const BANNED = [
  "seamless", "revolutionary", "cutting-edge", "cutting edge", "unleash", "empower", "next-gen", "next generation",
  "blazing", "world-class", "game-chang", "supercharge", "effortless", "ai-powered", "magic", "lorem", "ipsum",
  "placeholder text", "coming soon", "todo", "fixme", "oops", "awesome", "amazing", "delightful", "robust solution",
  "state-of-the-art", "harness the power", "elevate",
];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(f)) files.push(p);
  }
};
ROOTS.forEach((r) => { try { walk(r); } catch { /* folder may not exist yet */ } });

const problems = [];
for (const f of files) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    const low = line.toLowerCase();
    for (const w of BANNED) if (low.includes(w)) problems.push(`${f}:${i + 1}  "${w}"`);
    if (EMOJI.test(line)) problems.push(`${f}:${i + 1}  emoji`);
  });
}
if (problems.length) {
  console.error("Copy problems:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`slop check: ${files.length} files clean`);
