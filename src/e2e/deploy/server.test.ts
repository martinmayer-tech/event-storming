// 0000148 and 0000149 REQ-001: the files that run the app on one Linux server, and the AWS firewall (ADR-0165, ADR-0166).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const server = path.resolve(import.meta.dirname, "../../../deploy/server");
const dir = mkdtempSync(path.join(tmpdir(), "es-server-"));
const { PATH = "", HOME = "" } = process.env;

function run(script: string, args: string[], settings = "settings") {
  return spawnSync(path.join(server, script), args, {
    encoding: "utf8",
    env: { PATH, HOME, SETTINGS_FILE: path.join(dir, settings), DATA_DIR: path.join(dir, "data") },
  });
}

const GOOD = ["example.com", "ops@example.com", "203.0.113.10"];
const read = (name = "settings") => readFileSync(path.join(dir, name), "utf8");

beforeAll(() => {
  const { status, stderr } = run("setup.sh", GOOD);
  expect(stderr).toBe("");
  expect(status).toBe(0);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("req-001-server-deployment settings (0000148)", () => {
  it("AC-1: setup.sh writes a private file with four different secrets", () => {
    expect(statSync(path.join(dir, "settings")).mode & 0o777).toBe(0o600);
    const secrets = [...read().matchAll(/^\w+_(?:PASSWORD|SECRET)=([0-9a-f]{48})$/gm)].map((match) => match[1]);
    expect(new Set(secrets).size).toBe(4);
    expect(read()).toContain("OIDC_ISSUER=https://id.example.com/realms/eventstorming\n");
  });

  it("AC-1: setup.sh never replaces the settings, because the databases hold their passwords", () => {
    const before = read();
    expect(run("setup.sh", GOOD).status).not.toBe(0);
    expect(read()).toBe(before);
  });

  it.each([
    ["a domain with a command", ["example.com;id", GOOD[1]!, GOOD[2]!]],
    ["a domain with a second line", ["example.com\nX=1", GOOD[1]!, GOOD[2]!]],
    ["a bad email", [GOOD[0]!, "ops", GOOD[2]!]],
    ["a host name as the address", [GOOD[0]!, GOOD[1]!, "server"]],
    ["a missing value", GOOD.slice(0, 2)],
  ])("AC-1: setup.sh refuses %s and writes nothing", (_name, args) => {
    expect(run("setup.sh", args, "refused").status).toBe(2);
    expect(() => read("refused")).toThrow();
  });

  it("AC-2: the realm holds no person, no test client, and no open registration", () => {
    const realm = JSON.parse(readFileSync(path.join(server, "realm/eventstorming-realm.json"), "utf8"));
    expect(realm.users).toBeUndefined();
    expect(realm.clients.map((client: { clientId: string }) => client.clientId)).toEqual(["canvas-web"]);
    expect(realm).toMatchObject({ registrationAllowed: false, bruteForceProtected: true, sslRequired: "external" });
  });
});

const hasCompose = spawnSync("docker", ["compose", "version"]).status === 0;
if (!hasCompose && process.env.CI) throw new Error("Docker Compose is required when CI is set");

describe.skipIf(!hasCompose)("req-001-server-deployment services (0000148)", { timeout: 30_000 }, () => {
  interface Service {
    image?: string;
    ports?: { published: string; protocol: string; host_ip?: string }[];
  }
  let merged: { services: Record<string, Service> };
  beforeAll(() => {
    const { status, stdout, stderr } = run("compose.sh", ["config", "--format", "json"]);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    merged = JSON.parse(stdout);
  });

  it("AC-2: only the proxy and coturn have public ports", () => {
    const open = Object.entries(merged.services).flatMap(([name, { ports = [] }]) =>
      ports.filter((port) => port.published.length < 6 && Number(port.published) < 49160).map((port) => `${name} ${port.published}/${port.protocol}`),
    );
    expect(open.sort()).toEqual(["coturn 3478/tcp", "coturn 3478/udp", "coturn 5349/tcp", "proxy 443/tcp", "proxy 443/udp", "proxy 80/tcp"]);
  });

  it("0000149 AC-2: the AWS firewall opens the same ports as the app, and the guide lists them", () => {
    const compose = new Set(
      Object.values(merged.services)
        .flatMap(({ ports = [] }) => ports)
        .map((port) => `${port.protocol} ${Number(port.published) >= 49160 ? "49160-49200" : port.published}`),
    );
    const terraform = readFileSync(path.join(server, "../aws/main.tf"), "utf8");
    const firewall = [...terraform.matchAll(/\{ protocol = "(\w+)", from = (\d+), to = (\d+) \}/g)].map(([, protocol, from, to]) =>
      from === to ? `${protocol} ${from}` : `${protocol} ${from}-${to}`,
    );
    expect(firewall.sort()).toEqual([...compose].sort());
    const guide = readFileSync(path.join(server, "README.md"), "utf8");
    for (const port of ["80", "443", "3478", "5349", "49160 to 49200"]) expect(guide).toContain(`| ${port} |`);
  });

  it("AC-2: the result holds no development password and no local address of the sign-in service", () => {
    const text = JSON.stringify(merged);
    for (const trace of ["localhost:8080", "start-dev", "eventstorming-turn-secret", ":eventstorming@", "local_certs"]) {
      expect(text, trace).not.toContain(trace);
    }
  });

  it("AC-2: the proxy passes one realm of the sign-in service and nothing else", () => {
    const caddyfile = readFileSync(path.join(server, "Caddyfile"), "utf8");
    expect(caddyfile.match(/@public path (.+)/)?.[1]).toBe("/realms/eventstorming/* /resources/*");
  });
});
