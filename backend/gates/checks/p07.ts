import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p07-compile",
    title: "contracts compile (Hardhat, solc 0.8.24, viaIR)",
    kind: "read",
    run: async () => {
      const r = spawnSync("pnpm", ["--filter", "@lazarus/contracts", "compile"], { shell: SHELL, stdio: "inherit" });
      if (r.status !== 0) throw new Error("hardhat compile failed");
    },
  },
];
