import path from "node:path";
import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";

type WebServer = Extract<NonNullable<PlaywrightTestConfig["webServer"]>, unknown[]>[number];

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const OIDC_ISSUER = "http://localhost:8080/realms/eventstorming";
const OIDC_JWKS_URL = "http://127.0.0.1:8080/realms/eventstorming/protocol/openid-connect/certs";

/**
 * A checkout of the base commit, set by CI for a same-runner run (ADR-0027).
 * Its sync server listens on port 1241 and its app on port 5181.
 */
const baseDir = process.env.PERF_BASE_DIR ? path.resolve(repoRoot, process.env.PERF_BASE_DIR) : null;

function servers(dir: string, syncPort: number, webPort: number): WebServer[] {
  return [
    {
      command: "pnpm --filter @event-storming/sync-server start",
      cwd: dir,
      env: {
        SYNC_STORAGE: "memory",
        PORT: String(syncPort),
        OIDC_ISSUER,
        OIDC_JWKS_URL,
        ALLOWED_ORIGINS: `http://127.0.0.1:${webPort}`,
      },
      url: `http://127.0.0.1:${syncPort}/health`,
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: `pnpm --filter @event-storming/canvas-web exec vite build && pnpm --filter @event-storming/canvas-web exec vite preview --port ${webPort} --strictPort --host 127.0.0.1`,
      cwd: dir,
      env: {
        VITE_SYNC_URL: `ws://127.0.0.1:${syncPort}`,
        VITE_OIDC_AUTHORITY: OIDC_ISSUER,
      },
      url: `http://127.0.0.1:${webPort}`,
      reuseExistingServer: false,
      timeout: 180000,
    },
  ];
}

export default defineConfig({
  testDir: ".",
  testMatch: "ci.perf.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 1800000,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:5180",
    viewport: { width: 1280, height: 800 },
    headless: true,
    launchOptions: {
      args: [],
    },
  },
  webServer: [...servers(repoRoot, 1240, 5180), ...(baseDir ? servers(baseDir, 1241, 5181) : [])],
});
