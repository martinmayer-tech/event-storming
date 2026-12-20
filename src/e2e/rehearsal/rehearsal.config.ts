import { defineConfig } from "@playwright/test";

/** `pnpm rehearse`: the production Compose files, a TLS proxy, and two browsers (ADR-0164). */
export default defineConfig({
  testDir: ".",
  testMatch: "public.rehearsal.ts",
  workers: 1,
  retries: 0,
  // The first run builds two images and starts Keycloak.
  timeout: 900_000,
  reporter: [["list"]],
});
