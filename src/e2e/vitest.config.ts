import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["perf/**/*.test.ts", "auth/**/*.test.ts", "deploy/**/*.test.ts", "repo/**/*.test.ts"],
    testTimeout: 30000,
  },
});
