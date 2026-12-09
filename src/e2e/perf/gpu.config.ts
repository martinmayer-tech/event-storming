import path from "node:path";
import { defineConfig } from "@playwright/test";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

export default defineConfig({
  testDir: ".",
  testMatch: "gpu.perf.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 1800000,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:5180",
    viewport: { width: 1280, height: 800 },
    headless: false,
    launchOptions: {
      args: [
        "--ignore-gpu-blocklist",
        "--enable-gpu-rasterization",
        ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
      ],
    },
  },
  webServer: [
    {
      command: "pnpm --filter @event-storming/sync-server start",
      cwd: repoRoot,
      env: { SYNC_STORAGE: "memory", PORT: "1240" },
      url: "http://127.0.0.1:1240/health",
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command:
        "pnpm --filter @event-storming/canvas-web exec vite build && pnpm --filter @event-storming/canvas-web exec vite preview --port 5180 --strictPort --host 127.0.0.1",
      cwd: repoRoot,
      env: { VITE_SYNC_URL: "ws://127.0.0.1:1240" },
      url: "http://127.0.0.1:5180",
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
});
