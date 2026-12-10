import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "ravintio-north-star/**",
      ".claude/**",
      ".perf-base/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Stdout carries the MCP protocol, so agent-mcp logs through its stderr logger only (R-004).
    files: ["src/agent-mcp/src/**"],
    rules: { "no-console": "error" },
  },
);
