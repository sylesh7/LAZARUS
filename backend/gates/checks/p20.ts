import { SHELL } from "@lazarus/core/platform";
import { spawnSync } from "node:child_process";
import type { Check } from "../types.js";

export const checks: Check[] = [
  {
    id: "p20-calibrate",
    title: "heartbeat post simulates on chain and fits 6 KiB",
    kind: "read",
    run: async () => {
      const r = spawnSync("pnpm", ["tsx", "scripts/calibrate-gas.ts"], { shell: SHELL, stdio: "inherit" });
      if (r.status !== 0) throw new Error("calibration failed");
      if (!process.env.LZ_GAS_POST) throw new Error("export LZ_GAS_POST from the calibration output, then re-run");
    },
  },
];
