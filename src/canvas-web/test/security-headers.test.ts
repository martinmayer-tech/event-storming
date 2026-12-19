// @vitest-environment node
// 0000139 REQ-001: the page sends a strict policy that follows its build settings (ADR-0155).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { nginxHeaders, securityHeaders } from "../securityHeaders";

const read = (file: string) => readFileSync(path.join(import.meta.dirname, "..", file), "utf8");
const DEPLOYED = {
  VITE_SYNC_URL: "wss://sync.example.com/",
  VITE_OIDC_AUTHORITY: "https://id.example.com/realms/main",
};

function directive(settings: Record<string, string>, name: string): string | undefined {
  const policy = securityHeaders(settings)["Content-Security-Policy"] ?? "";
  return policy.split("; ").find((part) => part.startsWith(`${name} `));
}

describe("req-001-security-headers (0000139)", () => {
  it("AC-1: scripts and styles come from the page only, and no site may frame the page", () => {
    expect(directive(DEPLOYED, "default-src")).toBe("default-src 'none'");
    expect(directive(DEPLOYED, "script-src")).toBe("script-src 'self'");
    expect(directive(DEPLOYED, "style-src")).toBe("style-src 'self'");
    expect(directive(DEPLOYED, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(DEPLOYED, "base-uri")).toBe("base-uri 'none'");
    expect(securityHeaders(DEPLOYED)).toMatchObject({
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    });
  });

  it("AC-1: the page connects to the configured sync server and identity provider only", () => {
    expect(directive(DEPLOYED, "connect-src")).toBe(
      "connect-src 'self' wss://sync.example.com https://sync.example.com https://id.example.com",
    );
  });

  it("AC-1: empty settings give the local addresses", () => {
    expect(directive({ VITE_SYNC_URL: "", VITE_OIDC_AUTHORITY: "" }, "connect-src")).toBe(
      "connect-src 'self' ws://localhost:1234 ws://127.0.0.1:1234 http://localhost:1234 http://127.0.0.1:1234 http://localhost:8080",
    );
  });

  it("AC-1: VITE_API_URL moves the REST origin, and VITE_CONNECT_ORIGINS adds origins", () => {
    const settings = {
      ...DEPLOYED,
      VITE_API_URL: "https://api.example.com",
      VITE_CONNECT_ORIGINS: "https://token.example.com, https://keys.example.com:8443",
    };
    expect(directive(settings, "connect-src")).toBe(
      "connect-src 'self' wss://sync.example.com https://api.example.com https://id.example.com https://token.example.com https://keys.example.com:8443",
    );
  });

  it.each([
    ["no scheme", "sync.example.com"],
    ["a second directive", "wss://a;script-src"],
    ["a quote", 'wss://a"b'],
    ["an nginx variable", "wss://a$host"],
    ["a wildcard", "wss://*.example.com"],
    ["a script URL", "javascript:alert(1)"],
  ])("AC-1: a sync URL with %s stops the build, and the message holds no value", (_case, value) => {
    expect(() => securityHeaders({ ...DEPLOYED, VITE_SYNC_URL: value })).toThrow(
      "VITE_SYNC_URL is not an absolute URL with a plain host name",
    );
  });

  it("AC-1: nginx sends each header on every response, from the file that the image build writes", () => {
    const lines = nginxHeaders(DEPLOYED).trim().split("\n");
    expect(lines).toHaveLength(4);
    for (const line of lines) expect(line).toMatch(/^add_header [A-Za-z-]+ "[^"$]+" always;$/);
    // A `location` with its own `add_header` would drop the inherited ones.
    expect(read("nginx.conf")).toMatch(/^ {2}include \/etc\/nginx\/security-headers\.conf;$/m);
    expect(read("nginx.conf")).not.toContain("add_header");
    expect(read("Dockerfile")).toContain("security-headers.conf /etc/nginx/security-headers.conf");
  });
});
