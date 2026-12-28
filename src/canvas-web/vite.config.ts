import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { discoveryPlugin } from "./discovery.ts";
import { securityHeaders } from "./securityHeaders.ts";

export default defineConfig(({ mode }) => ({
  // The discovery file tells an agent where the sync server is (ADR-0196).
  plugins: [react(), discoveryPlugin(loadEnv(mode, import.meta.dirname, "VITE_"))],
  // The dev server sends no policy, because its fast refresh needs inline scripts (ADR-0155).
  server: { port: 5173, host: true },
  preview: { headers: securityHeaders(loadEnv(mode, import.meta.dirname, "VITE_")) },
  // The policy allows fonts from the page's own origin only, so no font file becomes a data URL (ADR-0179).
  build: { assetsInlineLimit: (file: string) => (file.endsWith(".woff2") ? false : undefined) },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.tsx", "test/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
  },
}));
