import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p08-contract-tests",
    title: "Hardhat tests: registration & bonds",
    kind: "read",
    run: async () => {
      const r = spawnSync("pnpm", ["--filter", "@lazarus/contracts", "test"], { shell: SHELL, stdio: "inherit" });
      if (r.status !== 0) throw new Error("hardhat test failed");
    },
  },
];
