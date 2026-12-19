import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { securityHeaders } from "./securityHeaders.ts";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // The dev server sends no policy, because its fast refresh needs inline scripts (ADR-0155).
  server: { port: 5173, host: true },
  preview: { headers: securityHeaders(loadEnv(mode, import.meta.dirname, "VITE_")) },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.tsx", "test/**/*.test.ts"],
  },
}));
