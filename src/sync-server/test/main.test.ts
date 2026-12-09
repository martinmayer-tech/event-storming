import { spawn } from "node:child_process";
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
