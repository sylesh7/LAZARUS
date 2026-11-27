import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts", "services/*/test/**/*.test.ts", "gates/**/*.test.ts"],
    testTimeout: 30_000,
    pool: "forks",          // isolates crypto-heavy tests; friendlier to 8 GB RAM
    poolOptions: { forks: { singleFork: true } },
  },
});
