// Starts and stops the server of deploy/server on this machine (ADR-0164, ADR-0165).
import { execFileSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const PORT = 8543;
const TURN_PORT = 15349;
const DOMAIN = "rehearsal.test";
const at = (host: string) => `https://${host}.${DOMAIN}:${PORT}`;
export const CANVAS_ORIGIN = at("canvas");
export const SYNC_ORIGIN = at("sync");
export const IDENTITY_ORIGIN = at("id");

export interface Stack {
  /** The flags that make Chromium trust this certificate authority and find the host names. */
  browserArgs: string[];
  /** Runs one script of deploy/server and returns what it printed. */
  script(name: string, ...args: string[]): string;
  stop(): void;
}

export function startStack(): Stack {
  const dir = mkdtempSync(path.join(tmpdir(), "es-rehearsal-"));
  const env = {
    ...process.env,
    PROJECT: "es-rehearsal",
    SETTINGS_FILE: path.join(dir, "settings"),
    DATA_DIR: path.join(dir, "data"),
    EXTRA_FILE: "deploy/rehearsal/compose.rehearsal.yml",
    HTTPS_PORT: String(PORT),
    REHEARSAL_TURN_PORT: String(TURN_PORT),
    // No public authority knows these names, so Caddy signs the certificates itself.
    CADDY_GLOBAL_OPTION: "local_certs",
    TURN_URLS: `turns:turn.${DOMAIN}:${TURN_PORT}?transport=tcp`,
  };
  const script = (name: string, ...args: string[]) =>
    execFileSync(path.join(repoRoot, "deploy/server", name), args, { env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const stop = () => {
    try {
      script("compose.sh", "down", "--volumes", "--remove-orphans");
    } finally {
      // Containers wrote some of these files as other users, so a container removes them.
      execFileSync("docker", ["run", "--rm", "-v", `${dir}:/rehearsal`, "postgres:16-alpine", "rm", "-rf", "/rehearsal/data"]);
      rmSync(dir, { recursive: true, force: true });
    }
  };
  // A documentation address. coturn maps it to its own address, so no packet leaves the machine.
  script("setup.sh", DOMAIN, "ops@example.com", "203.0.113.10");
  try {
    script("compose.sh", "up", "--detach", "--build", "--wait", "--wait-timeout", "600");
    const authority = script("compose.sh", "exec", "-T", "proxy", "cat", "/data/caddy/pki/authorities/local/intermediate.crt");
    const key = new X509Certificate(authority).publicKey.export({ type: "spki", format: "der" });
    return {
      browserArgs: [
        `--host-resolver-rules=MAP *.${DOMAIN} 127.0.0.1`,
        `--ignore-certificate-errors-spki-list=${createHash("sha256").update(key).digest("base64")}`,
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
      script,
      stop,
    };
  } catch (error) {
    try {
      process.stderr.write(script("compose.sh", "logs", "--tail", "40"));
    } finally {
      stop();
    }
    throw error;
  }
}
