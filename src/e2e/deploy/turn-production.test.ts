// 0000033 REQ-001 and REQ-002: the production coturn override (ADR-0046).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const override = readFileSync(path.join(repoRoot, "deploy/coturn/compose.production.yml"), "utf8");

/** The four settings the override requires (ADR-0046). The sync server no longer reads TURN_URLS (ADR-0213). */
const SETTINGS = ["TURN_SECRET", "TURN_EXTERNAL_IP", "TURN_REALM", "TURN_TLS_DIR"];

describe("0000033 req-001 production override", () => {
  it("AC-1: coturn takes its secret, address, realm, and certificate, and serves TLS on 5349", () => {
    expect(override).toContain("- --use-auth-secret");
    expect(override).toMatch(/- --static-auth-secret=\$\{TURN_SECRET:\?/);
    expect(override).toMatch(/- --external-ip=\$\{TURN_EXTERNAL_IP:\?/);
    expect(override).toMatch(/- --realm=\$\{TURN_REALM:\?/);
    expect(override).toContain("- --cert=/etc/coturn/tls/cert.pem");
    expect(override).toContain("- --pkey=/etc/coturn/tls/key.pem");
    expect(override).toContain("- --tls-listening-port=5349");
    expect(override).toContain("- --no-multicast-peers");
    expect(override).not.toContain("--no-tls");
    expect(override).not.toContain("--no-dtls");
    expect(override).toMatch(/\$\{TURN_TLS_DIR:\?[^}]*\}:\/etc\/coturn\/tls:ro/);
  });

  it("AC-2: coturn refuses relays to every special-purpose range, and to no other", () => {
    const denied = [...override.matchAll(/- --denied-peer-ip=(\S+)/g)].map((m) => m[1]);
    // The IANA special-purpose registries (ADR-0153). coturn reads a range such as `::-::ffff:ffff`
    // as every IPv4 address and then refuses all voice, so the list names `::1` alone.
    expect(denied).toEqual([
      "0.0.0.0-0.255.255.255",
      "10.0.0.0-10.255.255.255",
      "100.64.0.0-100.127.255.255",
      "127.0.0.0-127.255.255.255",
      "169.254.0.0-169.254.255.255",
      "172.16.0.0-172.31.255.255",
      "192.0.0.0-192.0.0.255",
      "192.0.2.0-192.0.2.255",
      "192.88.99.0-192.88.99.255",
      "192.168.0.0-192.168.255.255",
      "198.18.0.0-198.19.255.255",
      "198.51.100.0-198.51.100.255",
      "203.0.113.0-203.0.113.255",
      "240.0.0.0-255.255.255.255",
      "::1",
      "64:ff9b::-64:ff9b:1:ffff:ffff:ffff:ffff:ffff",
      "100::-100::ffff:ffff:ffff:ffff",
      "2001::-2001:1ff:ffff:ffff:ffff:ffff:ffff:ffff",
      "2001:db8::-2001:db8:ffff:ffff:ffff:ffff:ffff:ffff",
      "2002::-2002:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
      "3fff::-3fff:fff:ffff:ffff:ffff:ffff:ffff:ffff",
      "5f00::-5f00:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
      "fc00::-fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
      "fe80::-feff:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
    ]);
  });

  it("0000147 AC-2 and AC-3: coturn relays to its own address, and allows no other private one", () => {
    // Without both settings, coturn answers 403 to two people who both need the relay (ADR-0164).
    expect(override).toContain("- --relay-ip=$$(hostname -i)");
    expect([...override.matchAll(/- --allowed-peer-ip=(.+)/g)].map((m) => m[1])).toEqual(["$$(hostname -i)", "172.30.90.250"]);
    expect(override).toContain("- --no-tcp-relay");
  });

  it("0000137 AC-3: one person holds at most 12 relays, and all people fit the relay ports", () => {
    expect(override).toContain("- --user-quota=12");
    expect(override).toContain("- --total-quota=40");
    const [, min, max] = /--min-port=(\d+)\s+- --max-port=(\d+)/.exec(override) ?? [];
    expect(Number(max) - Number(min) + 1).toBeGreaterThanOrEqual(40);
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
