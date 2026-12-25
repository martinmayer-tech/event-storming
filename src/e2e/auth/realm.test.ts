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
    // The service account of the team client is no person (ADR-0169).
    const users = (realm.users as { username: string; email: string; emailVerified: boolean; serviceAccountClientId?: string }[]).filter(
      (u) => u.serviceAccountClientId === undefined,
    );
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

describe("0000153 REQ-001 team roles in the test realm (ADR-0169)", () => {
  type User = { username: string; realmRoles?: string[]; serviceAccountClientId?: string; clientRoles?: Record<string, string[]> };
  const users = realm.users as User[];
  const user = (name: string): User => {
    const found = users.find((u) => u.username === name);
    if (!found) throw new Error(`user ${name} missing`);
    return found;
  };

  it("holds the team-owner and team-admin realm roles", () => {
    const names = (realm.roles.realm as { name: string }[]).map((r) => r.name);
    expect(names).toEqual(expect.arrayContaining(["team-owner", "team-admin"]));
  });

  it("makes alice an Owner, bob an Admin, and carol a Member", () => {
    expect(user("alice").realmRoles).toContain("team-owner");
    expect(user("bob").realmRoles).toContain("team-admin");
    expect(user("carol").realmRoles).not.toContain("team-owner");
    expect(user("carol").realmRoles).not.toContain("team-admin");
  });

  it("gives the team client a service account that manages people and nothing more", () => {
    const team = client("sync-server-team");
    expect(team.publicClient).toBe(false);
    expect(team.serviceAccountsEnabled).toBe(true);
    expect(team.standardFlowEnabled).toBe(false);
    expect(team.directAccessGrantsEnabled).toBe(false);
    const account = users.find((u) => u.serviceAccountClientId === "sync-server-team");
    expect(account?.clientRoles?.["realm-management"]?.sort()).toEqual(["manage-users", "query-users", "view-realm", "view-users"]);
  });

  it("gives the sync server the team settings in Compose", () => {
    expect(compose).toContain("KEYCLOAK_URL: http://keycloak:8080");
    expect(compose).toContain("TEAM_CLIENT_SECRET: ${TEAM_CLIENT_SECRET:-eventstorming-team-secret}");
  });
});
