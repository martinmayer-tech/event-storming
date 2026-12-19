// 0000121 REQ-001: coturn reloads a renewed certificate with no restart (ADR-0136).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const override = readFileSync(path.join(repoRoot, "deploy/coturn/compose.production.yml"), "utf8");

/** Returns the lines of one top-level service in the override, or "" when it is missing. */
function serviceBlock(name: string): string {
  const start = override.indexOf(`\n  ${name}:\n`);
  if (start < 0) return "";
  const rest = override.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[a-z][\w-]*:\n/);
  return next < 0 ? rest : rest.slice(0, next + 1);
}

describe("0000121 req-001 certificate reload", () => {
  const reload = serviceBlock("coturn-cert-reload");

  it("AC-1: a reload service shares the coturn PID namespace with the folder read-only", () => {
    expect(reload).not.toBe("");
    expect(reload).toContain("image: coturn/coturn:4.19.2");
    expect(reload).toContain('pid: "service:coturn"');
    expect(reload).toContain('user: "nobody"');
    expect(reload).toMatch(/\$\{TURN_TLS_DIR:\?[^}]*\}:\/etc\/coturn\/tls:ro/);
    expect(reload).not.toContain("ports:");
    expect(reload).not.toContain("docker.sock");
  });

  it("AC-1: it hashes both files every 60 s and sends SIGUSR2 to coturn on a change", () => {
    expect(reload).toContain("sha256sum");
    expect(reload).toContain("/etc/coturn/tls/cert.pem");
    expect(reload).toContain("/etc/coturn/tls/key.pem");
    expect(reload).toContain("sleep 60");
    expect(reload).toContain("kill -USR2 1");
  });
});
