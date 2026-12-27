// @vitest-environment node
// 0000163 REQ-001: the shared design tokens, the self-hosted fonts, and the base controls (ADR-0179).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { securityHeaders } from "../securityHeaders";
import viteConfig from "../vite.config";

const root = path.join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

/** The light values of the handoff's tokens table, under the handoff's shared names. */
const TOKENS: Record<string, string> = {
  "--es-ground": "#fafaf8",
  "--es-board": "#f5f5f2",
  "--es-board-dot": "#d3d2cb",
  "--es-surface": "#ffffff",
  "--es-surface-sunken": "#f1f1ee",
  "--es-border": "#e2e2dd",
  "--es-border-strong": "#c9c9c2",
  "--es-divider": "#ecece8",
  "--es-text": "#1f2328",
  "--es-text-muted": "#5b616b",
  "--es-accent": "#2f5bd3",
  "--es-accent-hover": "#1e3f9e",
  "--es-accent-tint": "#e8eefb",
  "--es-success": "#1f7a4d",
  "--es-warning": "#8a4b00",
  "--es-warning-mark": "#c77700",
  "--es-warning-fill": "#fff6e5",
  "--es-warning-edge": "#f0d29a",
  "--es-danger": "#b42318",
  "--es-danger-fill": "#fdecea",
  "--es-danger-edge": "#f3b8b1",
  "--es-scrim": "rgba(20, 22, 26, 0.45)",
  "--es-font-body": '"Inter", system-ui, sans-serif',
  "--es-font-heading": '"Space Grotesk", "Inter", system-ui, sans-serif',
  "--es-radius-sm": "6px",
  "--es-radius-md": "8px",
  "--es-radius-lg": "12px",
  "--es-radius-xl": "14px",
  "--es-elevation-1": "0 2px 8px rgba(20, 20, 20, 0.08)",
  "--es-elevation-2": "0 12px 32px rgba(20, 20, 20, 0.16)",
  "--es-elevation-3": "0 24px 64px rgba(20, 20, 20, 0.28)",
};

function declarations(css: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const match of css.matchAll(/(--es-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) found[name] = value.trim();
  }
  return found;
}

describe("0000163 REQ-001 design tokens", () => {
  it("AC-1: tokens.css declares exactly the shared names, with the light values", () => {
    expect(declarations(read("src/tokens.css"))).toEqual(TOKENS);
  });

  it("AC-1: main.tsx imports tokens.css once, before styles.css", () => {
    const main = read("src/main.tsx");
    expect(main.match(/import "\.\/tokens\.css";/g)).toHaveLength(1);
    expect(main.indexOf('"./tokens.css"')).toBeLessThan(main.indexOf('"./styles.css"'));
    const others = readdirSync(path.join(root, "src")).filter((file) => file !== "main.tsx");
    for (const file of others) expect(read(`src/${file}`)).not.toContain("tokens.css");
  });

  it("AC-1: styles.css uses only the shared token names", () => {
    const used = new Set(Array.from(read("src/styles.css").matchAll(/var\((--es-[a-z0-9-]+)\)/g), (m) => m[1]));
    expect(used.size).toBeGreaterThan(10);
    for (const name of used) expect(Object.keys(TOKENS)).toContain(name);
  });

  it("AC-2: the page loads Inter 400, 500, and 600, and Space Grotesk 500 and 600", () => {
    const imports = Array.from(read("src/main.tsx").matchAll(/import "(@fontsource\/[^"]+)";/g), (m) => m[1]);
    expect(imports).toEqual([
      "@fontsource/inter/400.css",
      "@fontsource/inter/500.css",
      "@fontsource/inter/600.css",
      "@fontsource/space-grotesk/500.css",
      "@fontsource/space-grotesk/600.css",
    ]);
  });

  it("AC-2: every font file comes from the app itself, so the policy keeps font-src 'self'", () => {
    for (const file of ["inter/400.css", "inter/600.css", "space-grotesk/600.css"]) {
      const css = read(`node_modules/@fontsource/${file}`);
      const urls = Array.from(css.matchAll(/url\(([^)]+)\)/g), (m) => m[1] ?? "");
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) expect(url).toMatch(/^\.\/files\/[a-z0-9-]+\.woff2$/);
    }
    const policy = securityHeaders({ VITE_SYNC_URL: "", VITE_OIDC_AUTHORITY: "" })["Content-Security-Policy"] ?? "";
    expect(policy.split("; ")).toContain("font-src 'self'");
    for (const file of ["src/styles.css", "src/tokens.css", "index.html"]) {
      expect(read(file)).not.toMatch(/fonts\.(googleapis|gstatic)\.com|@import\s+url\(\s*["']?https?:/);
    }
  });

  it("AC-2: the build never inlines a font file as a data URL, which font-src 'self' would block", () => {
    const config = typeof viteConfig === "function" ? viteConfig({ mode: "production", command: "build" }) : viteConfig;
    const limit = (config as { build?: { assetsInlineLimit?: unknown } }).build?.assetsInlineLimit;
    expect(typeof limit).toBe("function");
    const decide = limit as (file: string, content: Buffer) => boolean | undefined;
    expect(decide("/x/files/space-grotesk-vietnamese-600-normal.woff2", Buffer.alloc(100))).toBe(false);
    expect(decide("/x/logo.svg", Buffer.alloc(100))).toBeUndefined();
  });

  it("AC-2: the build ships the Open Font License of each font", () => {
    for (const font of ["inter", "space-grotesk"]) {
      const file = path.join(root, "public", "licences", `${font}-OFL.txt`);
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, "utf8")).toContain("SIL Open Font License, Version 1.1");
    }
  });

  it("AC-3: styles.css holds the base controls of the design", () => {
    const css = read("src/styles.css");
    for (const selector of [
      ".es-button-primary",
      ".es-button-secondary",
      ".es-button-danger",
      ".es-input",
      ".es-select",
      ".es-segmented",
      ".es-dialog",
      ".es-scrim",
      ".es-badge",
    ]) {
      expect(css).toMatch(new RegExp(`^${selector.replace(".", "\\.")}( \\{|,$)`, "m"));
    }
    expect(css).toMatch(/:focus-visible \{\s*outline: 2px solid var\(--es-accent\);\s*outline-offset: 2px;/);
    expect(css).toMatch(/\.es-dialog \{[^}]*border-radius: var\(--es-radius-xl\);[^}]*box-shadow: var\(--es-elevation-3\);/);
    expect(css).toMatch(/\.es-scrim \{[^}]*background: var\(--es-scrim\);/);
  });
});
