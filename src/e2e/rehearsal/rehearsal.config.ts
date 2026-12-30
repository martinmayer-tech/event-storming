import { defineConfig } from "@playwright/test";

/**
 * `pnpm rehearse`: the production Compose files, a TLS proxy, and two browsers (ADR-0164).
 * `pnpm rehearse:joint`: the same files with the proximity service at the pin, as both guides install them (ADR-0217).
 */
export default defineConfig({
  testDir: ".",
  testMatch: "*.rehearsal.ts",
  workers: 1,
  retries: 0,
  // The first run builds two images and starts Keycloak.
  timeout: 900_000,
  reporter: [["list"]],
});
