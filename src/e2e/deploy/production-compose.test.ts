// 0000136 REQ-001: the production command starts no development service (ADR-0152).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const FILES = ["-f", "docker-compose.yml", "-f", "deploy/coturn/compose.production.yml"];

/** Every setting the production command requires. The values exist in this test only. */
const SETTINGS: Record<string, string> = {
  ALLOWED_ORIGINS: "https://canvas.example.com",
  OIDC_ISSUER: "https://id.example.com/realms/main",
  POSTGRES_PASSWORD: "test-database-value",
  TURN_EXTERNAL_IP: "203.0.113.10",
  TURN_REALM: "turn.example.com",
  TURN_SECRET: "test-relay-value-0123456789",
  TURN_TLS_DIR: "/srv/turn-tls",
  TURN_URLS: "turns:turn.example.com:5349?transport=tcp",
  VITE_SYNC_URL: "wss://sync.example.com",
};

interface Service {
  command?: string[];
  build?: { args?: Record<string, string> };
  depends_on?: Record<string, unknown>;
  environment?: Record<string, string>;
  ports?: { host_ip?: string; published: string }[];
}

/** Merges the files as `docker compose up` would. It starts nothing and needs no Docker daemon. */
function compose(env: Record<string, string>, files = FILES): { status: number | null; stdout: string; stderr: string } {
  const { PATH = "", HOME = "" } = process.env;
  // An empty env file keeps a developer's own `.env` out of the result.
  return spawnSync("docker", ["compose", "--env-file", "/dev/null", ...files, "config", "--format", "json"], {
    cwd: repoRoot,
    encoding: "utf8",
    env: { PATH, HOME, ...env },
  });
}

function services(env: Record<string, string>, files = FILES): Record<string, Service> {
  const { status, stdout, stderr } = compose(env, files);
  expect(stderr).toBe("");
  expect(status).toBe(0);
  return (JSON.parse(stdout) as { services: Record<string, Service> }).services;
}

const hasCompose = spawnSync("docker", ["compose", "version"]).status === 0;
if (!hasCompose && process.env.CI) throw new Error("Docker Compose is required when CI is set");

describe.skipIf(!hasCompose)("req-001-production-compose-split (0000136)", { timeout: 30_000 }, () => {
  it("AC-1: the production services hold no Keycloak, and the server waits for the database only", () => {
    const merged = services(SETTINGS);
    expect(Object.keys(merged).sort()).toEqual(["canvas-web", "coturn", "coturn-cert-reload", "postgres", "sync-server"]);
    expect(Object.keys(merged["sync-server"]?.depends_on ?? {})).toEqual(["postgres"]);
  });

  it("AC-1: the local command still starts Keycloak", () => {
    expect(services({}, ["-f", "docker-compose.yml"])).toHaveProperty("keycloak");
  });

  it.each(Object.keys(SETTINGS))("AC-2: Compose stops and names %s when it is missing", (name) => {
    const rest = Object.fromEntries(Object.entries(SETTINGS).filter(([key]) => key !== name));
    const { status, stderr } = compose(rest);
    expect(status).not.toBe(0);
    expect(stderr).toContain(name);
  });

  it("AC-3: the result holds the given values and no development default", () => {
    const merged = services(SETTINGS);
    expect(merged["sync-server"]?.environment).toMatchObject({
      ALLOWED_ORIGINS: SETTINGS.ALLOWED_ORIGINS,
      DATABASE_URL: "postgres://eventstorming:test-database-value@postgres:5432/eventstorming",
      OIDC_AUDIENCE: "sync-server",
      // Empty, so the server derives the key set address from the issuer.
      OIDC_JWKS_URL: "",
      OIDC_ISSUER: SETTINGS.OIDC_ISSUER,
    });
    expect(merged.postgres?.environment).toMatchObject({ POSTGRES_PASSWORD: "test-database-value" });
    expect(merged["canvas-web"]?.build?.args).toMatchObject({
      VITE_OIDC_AUTHORITY: SETTINGS.OIDC_ISSUER,
      VITE_SYNC_URL: SETTINGS.VITE_SYNC_URL,
    });
    const text = JSON.stringify(merged);
    for (const trace of ["localhost", "keycloak", "realms/eventstorming", "eventstorming-turn-secret", ":eventstorming@"]) {
      expect(text, trace).not.toContain(trace);
    }
    // A proxy on the host serves both web ports over TLS.
    for (const name of ["canvas-web", "sync-server"]) {
      expect(merged[name]?.ports?.map((port) => port.host_ip)).toEqual(["127.0.0.1"]);
    }
    expect(merged.postgres?.ports).toBeUndefined();
  });
});
