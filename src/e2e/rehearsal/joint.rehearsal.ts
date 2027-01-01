// 0000218: the server of deploy/server and the proximity service at the pin install together, as both guides say (ADR-0217).
// deploy/rehearsal/joint-install.sh runs the install steps. The test then runs the checks of both guides through Caddy
// with local certificates. Two people sign in, get tickets from the sync server, join the space, and chat.
import { execFileSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { networkInterfaces, tmpdir } from "node:os";
import path from "node:path";
import { chromium, expect, test, type Browser, type Page, type Response, type WebSocket } from "@playwright/test";
import type { TestUser } from "../auth/signIn";
import { chatRows, openChat, sendChat, share } from "../voice/panel";
import { addUser, firstSignIn, type ServerScript } from "./firstSignIn";
import { CANVAS_ORIGIN, DOMAIN, IDENTITY_ORIGIN, PORT } from "./stack";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const CHAT_ORIGIN = `https://chat.${DOMAIN}:${PORT}`;
const MEDIA_ORIGIN = `https://media.${DOMAIN}:${PORT}`;
/** The answers of "Check voice and chat" in deploy/server/README.md, in its order. */
const PUBLIC_ANSWERS = [`${CHAT_ORIGIN}/api/v1/me 401`, `${CHAT_ORIGIN}/healthz 404`, `${MEDIA_ORIGIN}/rtc/validate 401`, `${MEDIA_ORIGIN}/twirp/x 404`];

/** The IPv4 address of this machine that other machines reach, or the one that PUBLIC_IP names. */
function publicAddress(): string {
  if (process.env.PUBLIC_IP) return process.env.PUBLIC_IP;
  const found = Object.entries(networkInterfaces())
    .filter(([name]) => !/^(docker|br-|veth)/.test(name))
    .flatMap(([, addresses]) => addresses ?? [])
    .find((address) => address.family === "IPv4" && !address.internal);
  if (!found) throw new Error("No IPv4 address found. Set PUBLIC_IP.");
  return found.address;
}

/** Whether a TCP connection to the port opens within 5 seconds. */
function opens(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 5000 });
    const end = (open: boolean) => {
      socket.destroy();
      resolve(open);
    };
    socket.once("connect", () => end(true));
    socket.once("timeout", () => end(false));
    socket.once("error", () => end(false));
  });
}

interface Joint {
  address: string;
  browserArgs: string[];
  /** Runs one script of deploy/server. */
  script: ServerScript;
  /** Runs deploy/shared-server/compose.sh of the proximity checkout. */
  proximity(...args: string[]): string;
  /** Runs curl through Caddy, which trusts its local authority and finds the host names. */
  curl(args: string[], input?: string): string;
  /** A value of the app's settings. */
  setting(name: string): string;
  stop(): void;
}

function install(): Joint {
  const dir = mkdtempSync(path.join(tmpdir(), "es-joint-"));
  const settings = path.join(dir, "settings");
  const folder = path.join(dir, "proximity");
  const address = publicAddress();
  const env = {
    ...process.env,
    SETTINGS_FILE: settings,
    DATA_DIR: path.join(dir, "data"),
    EXTRA_FILE: "deploy/rehearsal/compose.rehearsal.yml",
    HTTPS_PORT: String(PORT),
    REHEARSAL_TURN_PORT: "15349",
    // No public authority knows these names, so Caddy signs the certificates itself.
    CADDY_GLOBAL_OPTION: "local_certs",
  };
  const run = (file: string, args: string[], input?: string) =>
    execFileSync(file, args, { cwd: repoRoot, env, encoding: "utf8", input, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "inherit"] });
  const script: ServerScript = (name, ...args) => run(path.join(repoRoot, "deploy/server", name), args);
  const proximity = (...args: string[]) => run(path.join(folder, "deploy/shared-server/compose.sh"), args);
  const stop = () => {
    try {
      // The service holds the app's network, so it stops first.
      if (existsSync(path.join(folder, "deploy/shared-server/.env"))) proximity("down", "--remove-orphans");
    } finally {
      try {
        script("compose.sh", "down", "--volumes", "--remove-orphans");
      } finally {
        // Containers wrote some of these files as other users, so a container removes them.
        execFileSync("docker", ["run", "--rm", "-v", `${dir}:/joint`, "postgres:16-alpine", "rm", "-rf", "/joint/data"]);
        rmSync(dir, { recursive: true, force: true });
      }
    }
  };
  try {
    execFileSync(path.join(repoRoot, "deploy/rehearsal/joint-install.sh"), [DOMAIN, address, folder], { cwd: repoRoot, env, stdio: ["ignore", "inherit", "inherit"] });
    const authority = (name: string) => script("compose.sh", "exec", "-T", "proxy", "cat", `/data/caddy/pki/authorities/local/${name}.crt`);
    const root = path.join(dir, "root.crt");
    writeFileSync(root, authority("root"));
    const key = new X509Certificate(authority("intermediate")).publicKey.export({ type: "spki", format: "der" });
    const hosts = [DOMAIN, ...["sync", "auth", "chat", "media"].map((name) => `${name}.${DOMAIN}`)];
    const resolve = hosts.flatMap((host) => ["--resolve", `${host}:${PORT}:127.0.0.1`]);
    return {
      address,
      browserArgs: [
        `--host-resolver-rules=MAP ${DOMAIN} 127.0.0.1, MAP *.${DOMAIN} 127.0.0.1`,
        `--ignore-certificate-errors-spki-list=${createHash("sha256").update(key).digest("base64")}`,
      ],
      script,
      proximity,
      curl: (args, input) => run("curl", ["-sS", "--max-time", "20", "--cacert", root, ...resolve, ...args], input),
      setting: (name) => readFileSync(settings, "utf8").match(new RegExp(`^${name}=(.*)$`, "m"))?.[1] ?? "",
      stop,
    };
  } catch (error) {
    try {
      process.stderr.write(script("compose.sh", "logs", "--tail", "40"));
      if (existsSync(path.join(folder, "deploy/shared-server/.env"))) process.stderr.write(proximity("logs", "--tail", "40"));
    } finally {
      stop();
    }
    throw error;
  }
}

let joint: Joint;
const browsers: Browser[] = [];

test.beforeAll(() => {
  joint = install();
});

test.afterAll(async () => {
  for (const browser of browsers) await browser.close();
  joint?.stop();
});

interface Visit {
  page: Page;
  /** The page's call for a ticket. */
  ticket: Promise<Response>;
  /** The page's socket to the chat host. */
  socket: Promise<WebSocket>;
}

async function openBoard(user: TestUser, canvasId: string, password?: string): Promise<Visit> {
  const browser = await chromium.launch({ args: joint.browserArgs });
  browsers.push(browser);
  const page = await (await browser.newContext()).newPage();
  const ticket = page.waitForResponse((answer) => answer.url().endsWith("/proximity/ticket") && answer.request().method() === "POST", { timeout: 90_000 });
  const socket = page.waitForEvent("websocket", { predicate: (opened) => opened.url().startsWith(CHAT_ORIGIN.replace("https", "wss")), timeout: 90_000 });
  await firstSignIn(page, user, `${CANVAS_ORIGIN}/c/${canvasId}`, joint.script, password);
  await expect(page.getByRole("status")).toHaveText("Connected");
  return { page, ticket, socket };
}

test("0000218: the app and the proximity service install together, and two people chat through Caddy", async () => {
  // Proximity "Check the result" 1 and 2: the service is ready with the app and voice, and reaches the keys of the realm.
  const ready = joint.proximity("logs", "--no-color", "proximity-server").split("\n").find((line) => line.includes("service ready"));
  expect(ready).toContain("event-storming");
  expect(ready).toContain('"voice":true');
  const keys = joint.proximity("exec", "-T", "proximity-server", "node", "-e", "fetch(process.env.OIDC_JWKS_URL).then((r) => console.log(r.status))");
  expect(keys.trim()).toBe("200");

  // "Check voice and chat": each public address answers with a valid certificate, in the order of the guide.
  const answers = PUBLIC_ANSWERS.map((line) => line.split(" ")[0]!).map((url) => `${url} ${joint.curl(["-o", "/dev/null", "-w", "%{http_code}", url])}`);
  expect(answers).toEqual(PUBLIC_ANSWERS);

  // The audio port answers, and nobody reaches the private ports 7880 and 1300. Only LiveKit publishes a port.
  expect(await opens(joint.address, 7881)).toBe(true);
  for (const host of [joint.address, "127.0.0.1"]) {
    for (const port of [7880, 1300]) expect(await opens(host, port), `${host}:${port}`).toBe(false);
  }
  const published = execFileSync("docker", ["ps", "--filter", "label=com.docker.compose.project=proximity", "--format", "{{.Names}} {{.Ports}}"], { encoding: "utf8" });
  expect(published).not.toMatch(/:(7880|1300)->/);
  expect(published).toMatch(/livekit.*:7881->7881\/tcp.*:7882->7882\/udp/);

  // Proximity "Check the result" 6 and 7: the backend's token from the public realm holds the role of a backend.
  const tokenUrl = `${IDENTITY_ORIGIN}/realms/eventstorming/protocol/openid-connect/token`;
  const grant = ["-d", "grant_type=client_credentials", "-d", "client_id=event-storming-backend", "--data-urlencode", "client_secret@-", tokenUrl];
  const token = (JSON.parse(joint.curl(grant, joint.setting("PROXIMITY_CLIENT_SECRET"))) as { access_token: string }).access_token;
  expect(token).toBeTruthy();
  expect(joint.curl(["-H", "@-", `${CHAT_ORIGIN}/api/v1/me`], `Authorization: Bearer ${token}`)).toContain('"role":"backend"');

  // Two people sign in. Each page gets a ticket from the sync server and joins the space on the chat host.
  const canvasId = `joint-${Date.now().toString(36)}`;
  const alice = await openBoard("alice", canvasId);
  // The guide adds a person before the invite, as "Add people" says.
  const bobPassword = addUser(joint.script, "bob");
  await share(alice.page, "bob@example.test");
  const bob = await openBoard("bob", canvasId, bobPassword);
  for (const { page } of [alice, bob]) await openChat(page);
  for (const visit of [alice, bob]) {
    const ticket = await visit.ticket;
    expect(ticket.status()).toBe(201);
    expect(((await ticket.json()) as { url: string }).url).toBe(CHAT_ORIGIN);
    expect((await visit.socket).isClosed()).toBe(false);
  }

  // A message of one person reaches the other through the space.
  await sendChat(alice.page, "Both guides work together.");
  await expect(chatRows(bob.page)).toHaveCount(1, { timeout: 10_000 });
  await expect(chatRows(bob.page).first()).toContainText("alice");
  await expect(chatRows(bob.page).first()).toContainText("Both guides work together.");
  await expect(chatRows(alice.page)).toHaveCount(1);
});
