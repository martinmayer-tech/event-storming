import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Several machine pauses of up to 4.4 s fit in one limit (ADR-0160).
    testTimeout: 30000,
    hookTimeout: 30000,
    // Several files reset the one shared test database, so files run one at a time.
    fileParallelism: false,
  },
});
