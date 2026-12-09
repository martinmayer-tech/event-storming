import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 10000,
    // Several files reset the one shared test database, so files run one at a time.
    fileParallelism: false,
  },
});
