// Starts and stops the server of deploy/server on this machine (ADR-0164, ADR-0165).
import { execFileSync, spawnSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
export const PORT = 8543;
const TURN_PORT = 15349;
export const DOMAIN = "rehearsal.test";
const at = (host: string) => `https://${host}:${PORT}`;
export const CANVAS_ORIGIN = at(DOMAIN);
export const SYNC_ORIGIN = at(`sync.${DOMAIN}`);
export const IDENTITY_ORIGIN = at(`auth.${DOMAIN}`);
/** The inbox of the Mailpit in deploy/rehearsal/compose.rehearsal.yml. */
export const MAILPIT_ORIGIN = "http://127.0.0.1:18125";

export interface Stack {
  /** The flags that make Chromium trust this certificate authority and find the host names. */
  browserArgs: string[];
  /** The folder of the server that holds its backups. */
  backups: string;
  /** The secret key that opens the copies in Azure Storage. The server never holds it. */
  secretKey: string;
  /** The public TLS address of coturn, and the shared secret that signs its names. */
  turn: { url: string; secret: string };
  /** The folder of the settings file, and the settings file itself. */
  dir: string;
  env: NodeJS.ProcessEnv;
  /** Runs one script of deploy/server and returns what it printed. */
  script(name: string, ...args: string[]): string;
  stop(): void;
}

/** Starts the stack from the checkout at `root`, the repository itself by default. 0000226 runs it from a clone. */
export function startStack(root = repoRoot): Stack {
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
  };
  const script = (name: string, ...args: string[]) =>
    execFileSync(path.join(root, "deploy/server", name), args, { env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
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
    script("compose.sh", "build", "offsite");
    const pair = script("compose.sh", "run", "--rm", "--no-deps", "-T", "--entrypoint", "age-keygen", "offsite");
    const settings: Record<string, string> = {
      OFFSITE_ACCOUNT: "devstoreaccount1",
      OFFSITE_CONTAINER: "backups",
      OFFSITE_RECIPIENT: pair.match(/public key: (age1\w+)/)![1]!,
      // The page answers any path, and its log shows the call.
      HEARTBEAT_URL: "http://canvas-web:5173/heartbeat",
      // Keycloak sends the set-up email to Mailpit, which needs no sign-in and offers no TLS (ADR-0172).
      SMTP_HOST: "mailpit",
      SMTP_PORT: "1025",
      SMTP_FROM: "noreply@rehearsal.test",
      SMTP_STARTTLS: "false",
    };
    const lines = readFileSync(env.SETTINGS_FILE, "utf8").replace(/^(\w+)=$/gm, (line, name: string) => (settings[name] ? `${name}=${settings[name]}` : line));
    writeFileSync(env.SETTINGS_FILE, lines);
    // 0000210 REQ-003: the databases first run on the network of a server before 0.57.0, as an update finds them.
    // compose.sh must refuse the update until a down, which keeps the volumes.
    const older = path.join(dir, "older-network.yml");
    writeFileSync(older, "networks:\n  default:\n    ipam: !reset {}\n");
    const files = ["docker-compose.yml", "deploy/coturn/compose.production.yml", "deploy/server/compose.server.yml", env.EXTRA_FILE, older];
    execFileSync("docker", ["compose", "-p", env.PROJECT, "--env-file", env.SETTINGS_FILE, ...files.flatMap((file) => ["-f", file]), "up", "--detach", "--wait", "postgres", "identity-db"], {
      cwd: root,
      env,
      stdio: ["ignore", "ignore", "inherit"],
    });
    const refused = spawnSync(path.join(root, "deploy/server/compose.sh"), ["up", "--detach", "--wait"], { env, encoding: "utf8" });
    if (refused.status !== 4 || !refused.stderr.includes("Run deploy/server/compose.sh down, then run this command again.")) {
      throw new Error(`compose.sh did not refuse an update onto the older network (exit ${refused.status}): ${refused.stderr}`);
    }
    script("compose.sh", "down");
    script("compose.sh", "up", "--detach", "--build", "--wait", "--wait-timeout", "600");
    const authority = script("compose.sh", "exec", "-T", "proxy", "cat", "/data/caddy/pki/authorities/local/intermediate.crt");
    const key = new X509Certificate(authority).publicKey.export({ type: "spki", format: "der" });
    return {
      browserArgs: [
        `--host-resolver-rules=MAP ${DOMAIN} 127.0.0.1, MAP *.${DOMAIN} 127.0.0.1`,
        `--ignore-certificate-errors-spki-list=${createHash("sha256").update(key).digest("base64")}`,
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
      backups: path.join(env.DATA_DIR, "backups"),
      secretKey: pair.match(/AGE-SECRET-KEY-\w+/)![0],
      dir,
      env,
      turn: { url: `turns:turn.${DOMAIN}:${TURN_PORT}?transport=tcp`, secret: lines.match(/^TURN_SECRET=(\w+)$/m)![1]! },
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
