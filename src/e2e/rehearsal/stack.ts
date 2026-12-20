// Starts and stops the production stack on this machine (0000147, ADR-0164).
import { execFileSync } from "node:child_process";
import { randomBytes, X509Certificate, createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const PORT = 8543;
const TURN_PORT = 15349;
const DOMAIN = "rehearsal.test";
const at = (host: string, scheme = "https") => `${scheme}://${host}.${DOMAIN}:${PORT}`;
export const CANVAS_ORIGIN = at("canvas");
export const SYNC_ORIGIN = at("sync");
const ISSUER_ORIGIN = at("id");

const FILES = ["docker-compose.yml", "deploy/coturn/compose.production.yml", "deploy/rehearsal/compose.rehearsal.yml"];

const composeArgs = (args: string[]) => ["compose", "-p", "es-rehearsal", ...FILES.flatMap((file) => ["-f", file]), ...args];

function compose(env: Record<string, string>, ...args: string[]): void {
  execFileSync("docker", composeArgs(args), {
    cwd: repoRoot,
    env: { ...process.env, ...env },
    stdio: ["ignore", "inherit", "inherit"],
  });
}

/** Makes a certificate authority for this run and one certificate for the four host names. */
function makeCertificates(dir: string): void {
  const openssl = (...args: string[]) => execFileSync("openssl", args, { cwd: dir, stdio: "pipe" });
  mkdirSync(path.join(dir, "tls"));
  openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=Rehearsal CA", "-keyout", "ca.key", "-out", "ca.pem");
  openssl("req", "-newkey", "rsa:2048", "-nodes", "-subj", `/CN=${DOMAIN}`, "-keyout", "tls/key.pem", "-out", "leaf.csr");
  writeFileSync(path.join(dir, "san.txt"), `subjectAltName=${["canvas", "sync", "id", "turn"].map((h) => `DNS:${h}.${DOMAIN}`).join(",")}\n`);
  openssl("x509", "-req", "-in", "leaf.csr", "-CA", "ca.pem", "-CAkey", "ca.key", "-CAcreateserial", "-days", "2", "-extfile", "san.txt", "-out", "tls/cert.pem");
  rmSync(path.join(dir, "ca.key"));
  // coturn runs as another user, so it must be able to read the key of this one run.
  chmodSync(dir, 0o755);
  chmodSync(path.join(dir, "tls/key.pem"), 0o644);
}

/** Copies the test realm and points its page client at the rehearsal host. */
function writeRealm(dir: string): void {
  const realm = JSON.parse(readFileSync(path.join(repoRoot, "deploy/keycloak/eventstorming-realm.json"), "utf8"));
  const client = realm.clients.find((entry: { clientId: string }) => entry.clientId === "canvas-web");
  client.redirectUris = [`${CANVAS_ORIGIN}/*`];
  client.webOrigins = [CANVAS_ORIGIN];
  client.attributes["post.logout.redirect.uris"] = `${CANVAS_ORIGIN}/*`;
  mkdirSync(path.join(dir, "realm"));
  writeFileSync(path.join(dir, "realm/eventstorming-realm.json"), JSON.stringify(realm));
}

export interface Stack {
  /** The flags that make Chromium trust this certificate and find the host names. */
  browserArgs: string[];
  /** Everything that one service has logged. */
  logs(service: string): string;
  stop(): void;
}

export function startStack(): Stack {
  const dir = mkdtempSync(path.join(tmpdir(), "es-rehearsal-"));
  const secret = () => randomBytes(24).toString("hex");
  const env = {
    REHEARSAL_DIR: dir,
    REHEARSAL_TURN_PORT: String(TURN_PORT),
    REHEARSAL_ISSUER_ORIGIN: ISSUER_ORIGIN,
    OIDC_ISSUER: `${ISSUER_ORIGIN}/realms/eventstorming`,
    ALLOWED_ORIGINS: CANVAS_ORIGIN,
    VITE_SYNC_URL: at("sync", "wss"),
    POSTGRES_PASSWORD: secret(),
    TURN_SECRET: secret(),
    // A documentation address. coturn maps it to its own address, so no packet leaves the machine.
    TURN_EXTERNAL_IP: "203.0.113.10",
    TURN_REALM: `turn.${DOMAIN}`,
    TURN_TLS_DIR: path.join(dir, "tls"),
    TURN_URLS: `turns:turn.${DOMAIN}:${TURN_PORT}?transport=tcp`,
  };
  const stop = () => {
    try {
      compose(env, "down", "--volumes", "--remove-orphans");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  try {
    makeCertificates(dir);
    writeRealm(dir);
    compose(env, "up", "--detach", "--build", "--wait", "--wait-timeout", "600");
  } catch (error) {
    try {
      compose(env, "logs", "--tail", "40");
    } finally {
      stop();
    }
    throw error;
  }
  const key = new X509Certificate(readFileSync(path.join(dir, "tls/cert.pem"))).publicKey.export({ type: "spki", format: "der" });
  return {
    browserArgs: [
      `--host-resolver-rules=MAP *.${DOMAIN} 127.0.0.1`,
      `--ignore-certificate-errors-spki-list=${createHash("sha256").update(key).digest("base64")}`,
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
    logs: (service) =>
      execFileSync("docker", composeArgs(["logs", "--no-color", service]), { cwd: repoRoot, env: { ...process.env, ...env }, encoding: "utf8" }),
    stop,
  };
}
