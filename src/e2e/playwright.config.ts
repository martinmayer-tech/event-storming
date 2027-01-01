import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const reuseExistingServer = !process.env.CI;

export default defineConfig({
  testDir: "tests",
  fullyParallel: false,
  // Each test signs in through Keycloak first, once per browser context.
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:5173",
  },
  projects: [
    {
      name: "chromium",
      // Fake media devices send a test tone, so no person grants the microphone (ADR-0137).
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
      },
    },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: [
    {
      command: "pnpm --filter @event-storming/sync-server start",
      cwd: repoRoot,
      env: {
        SYNC_STORAGE: "memory",
        PORT: "1234",
        OIDC_ISSUER: "http://localhost:8080/realms/eventstorming",
        OIDC_JWKS_URL: "http://127.0.0.1:8080/realms/eventstorming/protocol/openid-connect/certs",
        ALLOWED_ORIGINS: "http://127.0.0.1:5173",
        KEYCLOAK_URL: "http://127.0.0.1:8080",
        TEAM_CLIENT_SECRET: "eventstorming-team-secret",
        // The server's own mail, such as the board-link email of an invite, goes to Mailpit (ADR-0232).
        SMTP_HOST: "127.0.0.1",
        SMTP_PORT: "1025",
        SMTP_FROM: "noreply@eventstorming.test",
        SMTP_STARTTLS: "false",
        // Voice and chat through the proximity service of `docker compose up proximity-server` (ADR-0213).
        PROXIMITY_PUBLIC_URL: "http://localhost:1300",
        PROXIMITY_URL: "http://127.0.0.1:1300",
        PROXIMITY_TOKEN_URL: "http://127.0.0.1:8080/realms/eventstorming/protocol/openid-connect/token",
        PROXIMITY_CLIENT_ID: "event-storming-backend",
        PROXIMITY_CLIENT_SECRET: "event-storming-backend-secret",
      },
      url: "http://127.0.0.1:1234/health",
      reuseExistingServer,
      timeout: 60000,
    },
    {
      // The built page with the headers that the image sends, so every spec runs under the policy (ADR-0155).
      command:
        "pnpm --filter @event-storming/canvas-web exec vite build && pnpm --filter @event-storming/canvas-web exec vite preview --port 5173 --strictPort --host 127.0.0.1",
      cwd: repoRoot,
      env: {
        VITE_SYNC_URL: "ws://127.0.0.1:1234",
        VITE_OIDC_AUTHORITY: "http://localhost:8080/realms/eventstorming",
        VITE_CONNECT_ORIGINS: "http://localhost:1300,ws://localhost:1300,http://localhost:7880,ws://localhost:7880",
      },
      url: "http://127.0.0.1:5173",
      reuseExistingServer,
      timeout: 60000,
    },
  ],
});
