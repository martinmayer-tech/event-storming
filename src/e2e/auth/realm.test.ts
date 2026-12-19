import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const realm = JSON.parse(
  readFileSync(path.join(repoRoot, "deploy/keycloak/eventstorming-realm.json"), "utf8"),
);
const compose = readFileSync(path.join(repoRoot, "docker-compose.yml"), "utf8");

type Client = Record<string, unknown> & {
  clientId: string;
  attributes?: Record<string, string>;
  protocolMappers?: { protocolMapper: string; config: Record<string, string> }[];
};

function client(id: string): Client {
  const found = (realm.clients as Client[]).find((c) => c.clientId === id);
  if (!found) throw new Error(`client ${id} missing`);
  return found;
}

function hasSyncServerAudience(c: Client): boolean {
  return (c.protocolMappers ?? []).some(
    (m) =>
      m.protocolMapper === "oidc-audience-mapper" &&
      m.config["included.custom.audience"] === "sync-server" &&
      m.config["access.token.claim"] === "true",
  );
}

describe("req-001 test realm", () => {
  it("names the eventstorming realm", () => {
    expect(realm.realm).toBe("eventstorming");
    expect(realm.enabled).toBe(true);
  });

  it("serves canvas-web as a public client with the code flow and PKCE only", () => {
    const web = client("canvas-web");
    expect(web.publicClient).toBe(true);
    expect(web.standardFlowEnabled).toBe(true);
    expect(web.directAccessGrantsEnabled).toBe(false);
    expect(web.implicitFlowEnabled ?? false).toBe(false);
    expect(web.attributes?.["pkce.code.challenge.method"]).toBe("S256");
    expect(web.redirectUris).toEqual(
      expect.arrayContaining(["http://localhost:5173/*", "http://127.0.0.1:5173/*"]),
    );
    expect(hasSyncServerAudience(web)).toBe(true);
  });

  it("limits the password grant to the test-only e2e-cli client", () => {
    const cli = client("e2e-cli");
    expect(cli.publicClient).toBe(true);
    expect(cli.directAccessGrantsEnabled).toBe(true);
    expect(cli.standardFlowEnabled).toBe(false);
    expect(hasSyncServerAudience(cli)).toBe(true);
  });

  it("holds three test users with verified emails", () => {
    const users = realm.users as { username: string; email: string; emailVerified: boolean }[];
    expect(users.map((u) => u.username).sort()).toEqual(["alice", "bob", "carol"]);
    for (const user of users) {
      expect(user.emailVerified).toBe(true);
      expect(user.email).toMatch(/@example\.test$/);
    }
  });
});

describe("req-001 Keycloak in Docker Compose", () => {
  it("runs Keycloak 26.4 from Docker Hub and imports the realm", () => {
    expect(compose).toContain("image: keycloak/keycloak:26.4");
    expect(compose).toContain("start-dev");
    expect(compose).toContain("--import-realm");
    expect(compose).toContain("./deploy/keycloak:/opt/keycloak/data/import:ro");
    expect(compose).toContain("KC_HOSTNAME: http://localhost:8080");
  });

  it("binds Keycloak to the loopback address only", () => {
    expect(compose).toContain('"127.0.0.1:8080:8080"');
  });

  it("gives the sync server its issuer, key set, and origins", () => {
    expect(compose).toContain("OIDC_ISSUER: http://localhost:8080/realms/eventstorming");
    expect(compose).toContain(
      "OIDC_JWKS_URL: http://keycloak:8080/realms/eventstorming/protocol/openid-connect/certs",
    );
    expect(compose).toContain("ALLOWED_ORIGINS: http://localhost:5173,http://127.0.0.1:5173");
  });
});

describe("req-001 test realm sign-in rate", () => {
  it("runs coturn for proximity voice with a shared secret, and gives the sync server the TURN settings (ADR-0036)", () => {
    expect(compose).toContain("image: coturn/coturn:4.19.2");
    expect(compose).toContain("- --use-auth-secret");
    expect(compose).toContain('"127.0.0.1:3478:3478/udp"');
    expect(compose).toContain(
      "TURN_URLS: stun:localhost:3478,turn:localhost:3478?transport=udp,turn:localhost:3478?transport=tcp",
    );
  });

  it("turns brute-force protection off, because tests sign one user in many times a second", () => {
    expect(realm.bruteForceProtected).toBe(false);
  });
});
