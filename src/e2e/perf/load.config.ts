import path from "node:path";
import { defineConfig } from "@playwright/test";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

/** The load run starts its own memory sync server on port 1242, apart from the test ports (ADR-0139). */
export default defineConfig({
  testDir: ".",
  testMatch: "load.perf.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 1800000,
  reporter: [["list"]],
  webServer: [
    {
      command: "pnpm --filter @event-storming/sync-server start",
      cwd: repoRoot,
      env: {
        SYNC_STORAGE: "memory",
        PORT: "1242",
        OIDC_ISSUER: "http://localhost:8080/realms/eventstorming",
        OIDC_JWKS_URL: "http://127.0.0.1:8080/realms/eventstorming/protocol/openid-connect/certs",
        ALLOWED_ORIGINS: "http://127.0.0.1:5182",
      },
      url: "http://127.0.0.1:1242/health",
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});
