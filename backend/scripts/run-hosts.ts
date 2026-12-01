import { SHELL } from "@lazarus/core/platform";
import { spawn } from "node:child_process";

const roles = process.argv.slice(2).length ? process.argv.slice(2) : ["HOST_A", "HOST_B", "HOST_C"];
for (const role of roles) {
  const p = spawn("pnpm", ["--filter", "@lazarus/host", "start", "--", "--role", role], { shell: SHELL, stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const tag = `[${role}] `;
  p.stdout.on("data", (d) => process.stdout.write(String(d).split("\n").filter(Boolean).map((l) => tag + l).join("\n") + "\n"));
  p.stderr.on("data", (d) => process.stderr.write(tag + d));
  p.on("exit", (c) => console.log(`${tag}exited with ${c}`));
}
