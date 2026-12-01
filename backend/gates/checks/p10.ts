import { SHELL } from "@lazarus/core/platform";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p10-abi-sync",
    title: "ABI synced into @lazarus/core",
    kind: "read",
    run: async () => {
      const r = spawnSync("pnpm", ["abi:sync"], { shell: SHELL, stdio: "inherit" });
      if (r.status !== 0 || !existsSync("packages/core/abi/LazarusControl.json")) throw new Error("abi sync failed");
    },
  },
];
