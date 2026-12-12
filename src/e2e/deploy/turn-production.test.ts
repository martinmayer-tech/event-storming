// 0000033 REQ-001 and REQ-002: the production coturn override (ADR-0046).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const override = readFileSync(path.join(repoRoot, "deploy/coturn/compose.production.yml"), "utf8");

/** The five settings the override requires (ADR-0046). */
const SETTINGS = ["TURN_SECRET", "TURN_EXTERNAL_IP", "TURN_REALM", "TURN_TLS_DIR", "TURN_URLS"];

describe("0000033 req-001 production override", () => {
  it("AC-1: coturn takes its secret, address, realm, and certificate, and serves TLS on 5349", () => {
    expect(override).toContain("- --use-auth-secret");
    expect(override).toMatch(/- --static-auth-secret=\$\{TURN_SECRET:\?/);
    expect(override).toMatch(/- --external-ip=\$\{TURN_EXTERNAL_IP:\?/);
    expect(override).toMatch(/- --realm=\$\{TURN_REALM:\?/);
    expect(override).toContain("- --cert=/etc/coturn/tls/cert.pem");
    expect(override).toContain("- --pkey=/etc/coturn/tls/key.pem");
    expect(override).toContain("- --tls-listening-port=5349");
    expect(override).toContain("- --no-cli");
    expect(override).toContain("- --no-multicast-peers");
    expect(override).not.toContain("--no-tls");
    expect(override).not.toContain("--no-dtls");
    expect(override).toMatch(/\$\{TURN_TLS_DIR:\?[^}]*\}:\/etc\/coturn\/tls:ro/);
  });

  it("AC-2: coturn refuses relays to private, loopback, link-local, and shared ranges", () => {
    const denied = [...override.matchAll(/- --denied-peer-ip=(\S+)/g)].map((m) => m[1]);
    expect(denied).toEqual(
      expect.arrayContaining([
        "0.0.0.0-0.255.255.255",
        "10.0.0.0-10.255.255.255",
        "100.64.0.0-100.127.255.255",
        "127.0.0.0-127.255.255.255",
        "169.254.0.0-169.254.255.255",
        "172.16.0.0-172.31.255.255",
        "192.168.0.0-192.168.255.255",
        "::1",
        "fc00::-fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
        "fe80::-febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
      ]),
    );
  });

  it("AC-3: the override replaces the loopback ports with public ones", () => {
    expect(override).toContain("ports: !override");
    for (const port of ['"3478:3478/udp"', '"3478:3478/tcp"', '"5349:5349/tcp"', '"49160-49200:49160-49200/udp"']) {
      expect(override).toContain(port);
    }
    expect(override).not.toContain("127.0.0.1:");
  });
});

describe("0000033 req-002 required settings", () => {
  it("AC-1: the override requires every setting and gives none a default", () => {
    for (const name of SETTINGS) {
      expect(override, name).toMatch(new RegExp(`\\$\\{${name}:\\?`));
      expect(override, name).not.toMatch(new RegExp(`\\$\\{${name}:-`));
    }
  });
});
