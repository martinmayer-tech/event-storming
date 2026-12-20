import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // A short of memory Docker VM pauses PostgreSQL for seconds, several times in one hook (ADR-0160).
    testTimeout: 120000,
    hookTimeout: 120000,
    // Several files reset the one shared test database, so files run one at a time.
    fileParallelism: false,
  },
});
