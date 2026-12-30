import { spawn } from "node:child_process";
import { createServer, type AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";

const cwd = new URL("..", import.meta.url).pathname;

function run(env: Record<string, string>) {
  const base: NodeJS.ProcessEnv = { ...process.env, PORT: "0" };
  delete base.DATABASE_URL;
  delete base.SYNC_STORAGE;
  delete base.OIDC_ISSUER;
  delete base.OIDC_AUDIENCE;
  delete base.OIDC_JWKS_URL;
  delete base.ALLOWED_ORIGINS;
  delete base.PROXIMITY_PUBLIC_URL;
  delete base.PROXIMITY_URL;
  delete base.PROXIMITY_TOKEN_URL;
  delete base.PROXIMITY_CLIENT_ID;
  delete base.PROXIMITY_CLIENT_SECRET;
  delete base.TEAM_CLIENT_SECRET;
  delete base.TEAM_CLIENT_ID;
  delete base.TEAM_APP_CLIENT_ID;
  delete base.KEYCLOAK_URL;
  const child = spawn("./node_modules/.bin/tsx", ["src/main.ts"], {
    cwd,
    env: { ...base, ...env },
  });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => (stdout += chunk));
  child.stderr.on("data", (chunk) => (stderr += chunk));
  const exited = new Promise<number | null>((resolve) => child.on("exit", resolve));
  return { child, exited, out: () => ({ stdout, stderr }) };
}

/** The settings every start needs. No JWKS fetch happens at start-up. */
const configured = {
  OIDC_ISSUER: "http://localhost:8080/realms/eventstorming",
  ALLOWED_ORIGINS: "http://localhost:5173",
};

describe("req-001 main entry point", () => {
  it("exits 1 with storage-unavailable when DATABASE_URL is unset", { timeout: 20000 }, async () => {
    const proc = run({ ...configured });
    expect(await proc.exited).toBe(1);
    expect(proc.out().stderr).toContain('"event":"storage-unavailable"');
  });

  it("listens with memory storage when SYNC_STORAGE is memory", { timeout: 20000 }, async () => {
    const proc = run({ ...configured, SYNC_STORAGE: "memory" });
    const deadline = Date.now() + 15000;
    while (!proc.out().stdout.includes('"listening"') && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(proc.out().stdout).toContain('"storage":"memory"');
    proc.child.kill("SIGTERM");
    expect(await proc.exited).toBe(0);
  });
});

describe("req-002-token-check: main entry point", () => {
  it("exits 1 with auth-config-missing when OIDC_ISSUER is unset", { timeout: 20000 }, async () => {
    const proc = run({ ...configured, OIDC_ISSUER: "", SYNC_STORAGE: "memory" });
    expect(await proc.exited).toBe(1);
    expect(proc.out().stderr).toContain('"event":"auth-config-missing"');
    expect(proc.out().stdout).not.toContain('"listening"');
  });
});

describe("req-006-origin-allowlist: main entry point", () => {
  for (const value of [undefined, "", " , "]) {
    const label = value === undefined ? "unset" : JSON.stringify(value);
    it(`exits 1 with origin-config-missing when ALLOWED_ORIGINS is ${label}`, { timeout: 20000 }, async () => {
      const env: Record<string, string> = { ...configured, SYNC_STORAGE: "memory" };
      if (value === undefined) delete env.ALLOWED_ORIGINS;
      else env.ALLOWED_ORIGINS = value;
      const proc = run(env);
      expect(await proc.exited).toBe(1);
      expect(proc.out().stderr).toContain('"event":"origin-config-missing"');
      expect(proc.out().stdout).not.toContain('"listening"');
    });
  }
});

describe("0000207 main entry point proximity settings (ADR-0213)", () => {
  it("exits 1 with proximity-config-invalid for a partial set, and never prints the secret", { timeout: 20000 }, async () => {
    const proc = run({
      ...configured,
      SYNC_STORAGE: "memory",
      PROXIMITY_URL: "http://proximity.example.test",
      PROXIMITY_CLIENT_SECRET: "sentinel-proximity-secret-main",
    });
    expect(await proc.exited).toBe(1);
    expect(proc.out().stderr).toContain('"event":"proximity-config-invalid"');
    expect(proc.out().stderr).toContain("PROXIMITY_PUBLIC_URL");
    expect(proc.out().stderr + proc.out().stdout).not.toContain("sentinel-proximity-secret-main");
    expect(proc.out().stdout).not.toContain('"listening"');
  });
});

describe("0000153 REQ-001: main entry point team settings (ADR-0169)", () => {
  it("exits 1 with team-config-invalid for a bad KEYCLOAK_URL, and never prints the secret", { timeout: 20000 }, async () => {
    const proc = run({
      ...configured,
      SYNC_STORAGE: "memory",
      TEAM_CLIENT_SECRET: "sentinel-team-secret-main",
      KEYCLOAK_URL: "ftp://keycloak",
    });
    expect(await proc.exited).toBe(1);
    expect(proc.out().stderr).toContain('"event":"team-config-invalid"');
    expect(proc.out().stderr).toContain("KEYCLOAK_URL");
    expect(proc.out().stderr + proc.out().stdout).not.toContain("sentinel-team-secret-main");
  });
});

describe("0000099 REQ-001 start-up check order (ADR-0115)", () => {
  it("AC-1: reports storage-unavailable before a bad proximity setting", { timeout: 20000 }, async () => {
    const proc = run({ ...configured, PROXIMITY_URL: "bogus" });
    expect(await proc.exited).toBe(1);
    expect(proc.out().stderr).toContain('"event":"storage-unavailable"');
    expect(proc.out().stderr).not.toContain('"event":"proximity-config-invalid"');
  });
});

describe("0000105 REQ-001 port check (ADR-0121)", () => {
  for (const port of ["abc", "70000"]) {
    it(`AC-1: exits 1 with port-config-invalid for PORT=${port}`, { timeout: 20000 }, async () => {
      const proc = run({ ...configured, SYNC_STORAGE: "memory", PORT: port });
      expect(await proc.exited).toBe(1);
      expect(proc.out().stderr).toBe(
        '{"event":"port-config-invalid","reason":"PORT must be an integer from 0 to 65535"}\n',
      );
    });
  }

  it("AC-2: exits 1 with one listen-failed line when the port is busy", { timeout: 20000 }, async () => {
    const blocker = createServer();
    await new Promise<void>((resolve) => blocker.listen(0, "0.0.0.0", resolve));
    try {
      const { port } = blocker.address() as AddressInfo;
      const proc = run({ ...configured, SYNC_STORAGE: "memory", PORT: String(port) });
      expect(await proc.exited).toBe(1);
      expect(proc.out().stderr).toBe('{"event":"listen-failed","code":"EADDRINUSE"}\n');
    } finally {
      await new Promise((resolve) => blocker.close(resolve));
    }
  });
});
