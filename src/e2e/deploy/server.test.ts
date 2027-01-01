// 0000148, 0000149, and 0000151 REQ-001: the files that run the app on one Linux server, the AWS firewall, and the script
// that closes a new server (ADR-0165, ADR-0166, ADR-0168).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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

/** A stand-in for docker answers the network checks of compose.sh with no stack, and records nothing for them. */
const QUIET_CHECKS = 'case "$1" in network|ps|inspect) exit 0 ;; esac\n';

const GOOD = ["example.com", "ops@example.com", "203.0.113.10"];
const read = (name = "settings") => readFileSync(path.join(dir, name), "utf8");

beforeAll(() => {
  const { status, stderr } = run("setup.sh", GOOD);
  expect(stderr).toBe("");
  expect(status).toBe(0);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("req-001-server-deployment settings (0000148)", () => {
  it("AC-1: setup.sh writes a private file with six different secrets", () => {
    expect(statSync(path.join(dir, "settings")).mode & 0o777).toBe(0o600);
    const secrets = [...read().matchAll(/^\w+_(?:PASSWORD|SECRET)=([0-9a-f]{48})$/gm)].map((match) => match[1]);
    expect(new Set(secrets).size).toBe(6);
    // 0000209 REQ-001 AC-3: the backend's proximity client gets a secret, and voice and chat wait for the service's address.
    expect(read()).toMatch(/^PROXIMITY_CLIENT_SECRET=[0-9a-f]{48}$/m);
    expect(read()).toMatch(/^PROXIMITY_PUBLIC_URL=$/m);
    // 0000156 REQ-001 AC-2: the team client gets a secret, and the mail settings wait for a provider (ADR-0172).
    expect(read()).toMatch(/^TEAM_CLIENT_SECRET=[0-9a-f]{48}$/m);
    for (const name of ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM", "SMTP_USER", "SMTP_PASSWORD", "SMTP_STARTTLS"]) {
      expect(read(), name).toMatch(new RegExp(`^${name}=$`, "m"));
    }
    expect(read()).toContain("ALLOWED_ORIGINS=https://example.com\n");
    expect(read()).toContain("OIDC_ISSUER=https://auth.example.com/realms/eventstorming\n");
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
    // The only users are the service accounts of the team client (ADR-0172) and the backend's proximity client (0000209).
    expect(realm.users.map((user: { username: string }) => user.username)).toEqual([
      "service-account-sync-server-team",
      "service-account-event-storming-backend",
    ]);
    expect(realm.clients.map((client: { clientId: string }) => client.clientId)).toEqual([
      "canvas-web",
      "sync-server-team",
      "event-storming-backend",
    ]);
    expect(realm).toMatchObject({ registrationAllowed: false, bruteForceProtected: true, sslRequired: "external" });
  });

  it("0000156 REQ-001 AC-2: the realm holds the team roles and a team client whose secret comes from the settings", () => {
    const realm = JSON.parse(readFileSync(path.join(server, "realm/eventstorming-realm.json"), "utf8"));
    expect(realm.roles.realm.map((role: { name: string }) => role.name).sort()).toEqual(["account-setup", "board-guest", "team-admin", "team-owner"]);
    const team = realm.clients.find((client: { clientId: string }) => client.clientId === "sync-server-team");
    expect(team).toMatchObject({
      publicClient: false,
      serviceAccountsEnabled: true,
      standardFlowEnabled: false,
      directAccessGrantsEnabled: false,
      secret: "${TEAM_CLIENT_SECRET}",
    });
    const account = realm.users[0];
    expect(account.serviceAccountClientId).toBe("sync-server-team");
    expect(account.clientRoles["realm-management"].sort()).toEqual(["manage-users", "query-users", "view-realm", "view-users"]);
  });

  it("0000209 REQ-001 AC-1: the backend's proximity client has a service account, the audience mapper, and no other right", () => {
    type Client = { clientId: string; protocolMappers?: { name: string; protocolMapper: string; config: Record<string, string> }[] };
    const realm = JSON.parse(readFileSync(path.join(server, "realm/eventstorming-realm.json"), "utf8"));
    const client = (id: string): Client => realm.clients.find((one: Client) => one.clientId === id);
    expect(client("event-storming-backend")).toMatchObject({
      publicClient: false,
      serviceAccountsEnabled: true,
      standardFlowEnabled: false,
      implicitFlowEnabled: false,
      directAccessGrantsEnabled: false,
      fullScopeAllowed: false,
      secret: "${PROXIMITY_CLIENT_SECRET}",
    });
    // The backend and the page carry the same mapper, as the proximity guide names it.
    const mapper = client("canvas-web").protocolMappers?.find((one) => one.name === "proximity-chat audience");
    expect(mapper?.config["included.custom.audience"]).toBe("proximity-chat");
    expect(client("event-storming-backend").protocolMappers).toEqual([mapper]);
    const account = realm.users.find((user: { serviceAccountClientId?: string }) => user.serviceAccountClientId === "event-storming-backend");
    expect(account).toEqual({ username: "service-account-event-storming-backend", enabled: true, serviceAccountClientId: "event-storming-backend" });
  });
});
describe("0000158 REQ-001 invitation email theme (ADR-0173)", () => {
  const theme = path.resolve(server, "../keycloak/themes/eventstorming/email");
  const messages = () =>
    Object.fromEntries(
      readFileSync(path.join(theme, "messages/messages_en.properties"), "utf8")
        .split("\n")
        .filter((line) => line.includes("=") && !line.startsWith("#"))
        .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
    ) as Record<string, string>;

  it("AC-3: both realms send mail with the EventStorming theme", () => {
    for (const file of [path.join(server, "realm/eventstorming-realm.json"), path.resolve(server, "../keycloak/eventstorming-realm.json")]) {
      expect(JSON.parse(readFileSync(file, "utf8")).emailTheme).toBe("eventstorming");
    }
    expect(readFileSync(path.join(theme, "theme.properties"), "utf8")).toMatch(/^parent=base$/m);
    expect(readFileSync(path.resolve(server, "../../docker-compose.yml"), "utf8")).toContain(
      "./deploy/keycloak/themes/eventstorming:/opt/keycloak/themes/eventstorming:ro",
    );
  });

  it("AC-1: the email to a new person is an invitation, with no administrator and no list of actions", () => {
    const text = messages();
    expect(text.executeActionsSubject).toMatch(/invitation/i);
    for (const key of ["executeActionsBody", "executeActionsBodyHtml"]) {
      expect(text[key]).toMatch(/invited/);
      expect(text[key]).toContain("{0}");
      expect(text[key]).toContain("{4}");
      expect(text[key]).not.toContain("{3}");
      expect(text[key]).not.toMatch(/administrator|update your/i);
    }
  });

  it("AC-2: the email for a changed address asks the person to confirm it", () => {
    const text = messages();
    expect(text.emailVerificationSubject).toMatch(/confirm your email address/i);
    for (const key of ["emailVerificationBody", "emailVerificationBodyHtml"]) {
      expect(text[key]).toContain("{0}");
      expect(text[key]).toContain("{3}");
      expect(text[key]).not.toMatch(/someone has created/i);
    }
  });

  it("AC-1: every apostrophe in a message with values is doubled, as Java message formats need", () => {
    for (const [key, value] of Object.entries(messages())) {
      if (value.includes("{")) expect([key, value.replaceAll("''", "")]).toEqual([key, value.replaceAll("''", "").replaceAll("'", "")]);
    }
  });
});

describe("0000164 REQ-001 sign-in theme (ADR-0180)", () => {
  const theme = path.resolve(server, "../keycloak/themes/eventstorming/login");
  const file = (name: string) => readFileSync(path.join(theme, name), "utf8");
  const files = readdirSync(theme, { recursive: true, encoding: "utf8" }).filter((name) => /\.(ftl|css|properties|svg)$/.test(name));
  const messages = () =>
    Object.fromEntries(
      file("messages/messages_en.properties")
        .split("\n")
        .filter((line) => line.includes("=") && !line.startsWith("#"))
        .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
    ) as Record<string, string>;

  it("AC-1: both realms use the theme, which extends the base theme with its own style sheet", () => {
    for (const realm of [path.join(server, "realm/eventstorming-realm.json"), path.resolve(server, "../keycloak/eventstorming-realm.json")]) {
      expect(JSON.parse(readFileSync(realm, "utf8")).loginTheme).toBe("eventstorming");
    }
    expect(file("theme.properties")).toMatch(/^parent=base$/m);
    expect(file("theme.properties")).toMatch(/^styles=css\/login\.css$/m);
  });

  it("AC-4: no file of the theme shows the name Keycloak or loads anything from another host", () => {
    expect(files.length).toBeGreaterThan(5);
    for (const name of files) {
      const text = file(name).replace(/^\s*(#|<#--).*$/gm, "");
      expect(text, name).not.toMatch(/keycloak/i);
      expect(text, name).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
    }
    expect(Object.values(messages()).join("\n")).not.toMatch(/administrator|keycloak/i);
  });

  it("AC-5: the style sheet uses the token values of the app", () => {
    const declared = (css: string) => new Map([...css.matchAll(/(--es-[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
    const app = declared(readFileSync(path.resolve(server, "../../src/canvas-web/src/tokens.css"), "utf8"));
    const login = declared(file("resources/css/login.css"));
    const shared = [...login.keys()].filter((name) => app.has(name));
    expect(shared.length).toBeGreaterThan(15);
    for (const name of shared) expect([name, login.get(name)]).toEqual([name, app.get(name)]);
  });

  it("AC-6: the fonts come from the theme, with their Open Font License", () => {
    const css = file("resources/css/login.css");
    const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
    expect(urls.length).toBe(10);
    for (const url of urls) {
      expect(url).toMatch(/^\.\.\/fonts\/[a-z-]+-\d00-normal\.woff2$/);
      expect(statSync(path.join(theme, "resources/css", url)).size).toBeGreaterThan(1000);
    }
    for (const licence of ["inter-OFL.txt", "space-grotesk-OFL.txt"]) expect(file(`resources/licences/${licence}`)).toContain("SIL OPEN FONT LICENSE");
  });

  it("AC-2 and AC-3: the forms keep the field ids of the base pages, and errors reach assistive technology", () => {
    const login = file("login.ftl");
    for (const id of ['id="username"', 'id="password"', 'id="kc-login"', 'aria-describedby="es-message"']) expect(login).toContain(id);
    expect(file("template.ftl")).toMatch(/id="es-message"[^>]*role="<#if message\.type = 'error'/);
    const update = file("login-update-password.ftl");
    for (const id of ['id="password-new"', 'id="password-confirm"', 'role="alert"']) expect(update).toContain(id);
    const text = messages();
    expect(text.invalidUserMessage).toBe("That username or password doesn\\u2019t match. Try again.");
    expect(text.updatePasswordTitle).toBe("Set your password");
    expect(text.esNoAccount).toBe("No account? Ask a team Owner or Admin to add you.");
  });
});


describe("req-001-ovhcloud-server prepare.sh (0000151)", () => {
  // Stand-ins make the test look like root and record each command that would change the server.
  const bin = path.join(dir, "bin");
  const home = path.join(dir, "home");
  const changes = path.join(dir, "changes");
  beforeAll(() => {
    mkdirSync(bin);
    mkdirSync(path.join(home, ".ssh"), { recursive: true });
    const tool = (name: string, body: string) => writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
    tool("id", "echo 0");
    tool("getent", `echo "ubuntu:x:1000:1000::${home}:/bin/bash"`);
    tool("apt-get", `echo "$*" >>"${changes}"; exit 1`);
    writeFileSync(changes, "");
  });
  const prepare = (person: string, ...args: string[]) =>
    spawnSync(path.join(server, "prepare.sh"), args, { encoding: "utf8", env: { PATH: `${bin}:${PATH}`, SUDO_USER: person } });

  it.each([
    ["a person with no SSH key", "ubuntu", [], "ssh-copy-id ubuntu@"],
    ["root", "root", [], "Root loses its SSH access"],
    ["SSH from everywhere as a range", "ubuntu", ["0.0.0.0/0"], "/24 or smaller"],
    ["a range with a command", "ubuntu", ["198.51.100.7/32;id"], "Not an IPv4 range"],
  ])("AC-3: it refuses %s and changes nothing", (_name, person, args, message) => {
    const { status, stderr } = prepare(person, ...args);
    expect(status).toBe(2);
    expect(stderr).toContain(message);
    expect(readFileSync(changes, "utf8")).toBe("");
  });

  it("AC-3: it goes on once the person has a key", () => {
    writeFileSync(path.join(home, ".ssh/authorized_keys"), "ssh-ed25519 AAAATestKeyOnly test\n");
    expect(prepare("ubuntu", "198.51.100.7/32").stderr).toBe("");
    expect(readFileSync(changes, "utf8")).toBe("update\n");
  });
});

describe("first-user.sh, for a server with only a root password", () => {
  // Stand-ins for ssh and ssh-keygen record what the script would send, so no server is needed.
  const bin = path.join(dir, "first-user-bin");
  const log = path.join(dir, "first-user-log");
  const key = path.join(dir, "first-user-key");
  beforeAll(() => {
    mkdirSync(bin);
    const tool = (name: string, body: string) => writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
    tool("ssh-keygen", 'case " $* " in *" -y "*) [ -n "$NO_PASSPHRASE" ]; exit $? ;; esac\nwhile [ $# -gt 0 ]; do [ "$1" = -f ] && f=$2; shift; done\necho secret > "$f"; echo "ssh-ed25519 AAAATestKeyOnly test" > "$f.pub"');
    tool("ssh", `case " $* " in *BatchMode=yes*) echo "alex@203.0.113.10: Permission denied ($\{ANSWER:-publickey}).">&2; exit 255 ;; esac\n{ echo "ARGS $*"; [ -t 0 ] || cat; } >>"${log}"`);
  });
  const firstUser = (args: string[], input: string, extra: Record<string, string> = {}) => {
    rmSync(log, { force: true });
    rmSync(key, { force: true });
    rmSync(`${key}.pub`, { force: true });
    return spawnSync(path.join(server, "first-user.sh"), args, { encoding: "utf8", input, env: { PATH: `${bin}:${PATH}`, HOME, KEY_FILE: key, ...extra } });
  };
  const PASSWORDS = "a-long-password-1\na-long-password-1\n";
  const sent = () => readFileSync(log, "utf8");

  it.each([
    ["root as the user", ["root", "203.0.113.10"], PASSWORDS, "other than root"],
    ["a user name with a command", ["alex;id", "203.0.113.10"], PASSWORDS, "lower case"],
    ["an address with a command", ["alex", "203.0.113.10;id"], PASSWORDS, "Not a server address"],
    ["passwords that differ", ["alex", "203.0.113.10"], "a-long-password-1\nanother-password-2\n", "differ"],
    ["a short password", ["alex", "203.0.113.10"], "short\nshort\n", "12 characters"],
  ])("refuses %s before it contacts the server", (_name, args, input, message) => {
    const { status, stderr } = firstUser(args, input);
    expect(status).toBe(2);
    expect(stderr).toContain(message);
    expect(() => sent()).toThrow();
  });

  it("refuses a key with no passphrase, deletes it, and contacts nothing", () => {
    const { status, stderr } = firstUser(["alex", "203.0.113.10"], PASSWORDS, { NO_PASSPHRASE: "1" });
    expect(status).toBe(2);
    expect(stderr).toContain("needs a passphrase");
    expect(() => readFileSync(key)).toThrow();
    expect(() => sent()).toThrow();
  });

  it("makes the user as root, turns off passwords as the user, and checks from outside", () => {
    const { status, stdout, stderr } = firstUser(["alex", "203.0.113.10"], PASSWORDS);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const [asRoot, asUser] = sent().split(/^(?=ARGS )/m);
    expect(asRoot).toMatch(/ root@203\.0\.113\.10 /);
    expect(asRoot).toContain("a-long-password-1\nssh-ed25519 AAAATestKeyOnly test\n");
    expect(asUser).toMatch(/-i \S+first-user-key -o IdentitiesOnly=yes -t alex@203\.0\.113\.10 sudo sh -c/);
    expect(asUser).toContain("PasswordAuthentication no");
    expect(stdout).toContain("the server accepts only a key");
  });

  it("fails when the server still offers a password", () => {
    const { status, stderr } = firstUser(["alex", "203.0.113.10"], PASSWORDS, { ANSWER: "publickey,password" });
    expect(status).toBe(2);
    expect(stderr).toContain("another way in");
  });

  it("keeps an existing key", () => {
    firstUser(["alex", "203.0.113.10"], PASSWORDS);
    const again = spawnSync(path.join(server, "first-user.sh"), ["alex", "203.0.113.10"], { encoding: "utf8", input: PASSWORDS, env: { PATH: `${bin}:${PATH}`, HOME, KEY_FILE: key } });
    expect(again.status).toBe(2);
    expect(again.stderr).toContain("exists already");
  });
});

describe("0000156 REQ-001 team-setup.sh, for new and existing servers (ADR-0172)", () => {
  // A stand-in for docker records each call and its input, so no server is needed.
  const bin = path.join(dir, "team-bin");
  const calls = path.join(dir, "team-calls");
  const settings = path.join(dir, "team-settings");
  beforeAll(() => {
    mkdirSync(bin);
    // One line per argument, with line breaks inside an argument turned into spaces, then the input.
    writeFileSync(path.join(bin, "docker"), `#!/bin/sh\n${QUIET_CHECKS}{ echo CALL; for a in "$@"; do printf 'ARG %s' "$a" | tr '\\n' ' '; echo; done; echo INPUT; [ -t 0 ] || cat; } >>"${calls}"\n`, { mode: 0o755 });
  });
  /** Copies the settings of setup.sh, changes some lines, and runs the script on the copy. */
  const teamSetup = (args: string[], change: (text: string) => string = (text) => text) => {
    writeFileSync(settings, change(read()), { mode: 0o600 });
    rmSync(calls, { force: true });
    return spawnSync(path.join(server, "team-setup.sh"), args, {
      encoding: "utf8",
      env: { PATH: `${bin}:${PATH}`, HOME, SETTINGS_FILE: settings },
    });
  };
  const sent = () => readFileSync(calls, "utf8");
  /** Each call as its arguments and the lines of its input. */
  const parsed = () =>
    sent()
      .split(/^CALL\n/m)
      .filter(Boolean)
      .map((call) => {
        const [head = "", input = ""] = call.split(/^INPUT\n/m);
        return { args: head.split("\n").filter(Boolean).map((line) => line.replace(/^ARG /, "")), input: input.split("\n") };
      });
  const withMail = (text: string) =>
    text
      .replace(/^SMTP_HOST=$/m, "SMTP_HOST=smtp.example.com")
      .replace(/^SMTP_FROM=$/m, "SMTP_FROM=team@example.com")
      .replace(/^SMTP_USER=$/m, "SMTP_USER=team@example.com")
      .replace(/^SMTP_PASSWORD=$/m, 'SMTP_PASSWORD=pa"ss\\word');

  it.each([
    ["no user name", [], "Usage"],
    ["a user name with a command", ["alice;id"], "Not a user name"],
    ["a user name in upper case", ["Alice"], "Not a user name"],
  ])("refuses %s and calls nothing", (_name, args, message) => {
    const { status, stderr } = teamSetup(args);
    expect(status).toBe(2);
    expect(stderr).toContain(message);
    expect(() => sent()).toThrow();
  });

  it("refuses a mail host with a command, and changes nothing", () => {
    const { status, stderr } = teamSetup(["alice"], (text) => withMail(text).replace("SMTP_HOST=smtp.example.com", "SMTP_HOST=smtp;id"));
    expect(status).toBe(2);
    expect(stderr).toContain("SMTP_HOST");
    expect(() => sent()).toThrow();
  });

  it("AC-3: writes a missing secret into the settings of an older server, and keeps every other line", () => {
    const old = (text: string) => text.replace(/^TEAM_CLIENT_SECRET=.*\n/m, "");
    const { status, stdout, stderr } = teamSetup(["alice"], old);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const after = readFileSync(settings, "utf8");
    expect(after).toMatch(/^TEAM_CLIENT_SECRET=[0-9a-f]{48}$/m);
    expect(after.replace(/^TEAM_CLIENT_SECRET=.*\n/m, "")).toBe(old(read()));
    expect(statSync(settings).mode & 0o777).toBe(0o600);
    expect(stdout).toContain("password manager");
  });

  it("AC-3: keeps a secret that exists, so Keycloak and the sync server still match", () => {
    expect(teamSetup(["alice"]).status).toBe(0);
    expect(readFileSync(settings, "utf8")).toBe(read());
  });

  it("AC-3 and AC-4: hands the secrets to Keycloak through the input only, then restarts the sync server", () => {
    const { status, stderr } = teamSetup(["alice"], withMail);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const secret = read().match(/^TEAM_CLIENT_SECRET=(\w+)$/m)?.[1] ?? "";
    const [exec, restart] = parsed();
    const args = exec?.args ?? [];
    expect(args.slice(args.indexOf("exec"), args.indexOf("exec") + 4)).toEqual(["exec", "-T", "identity", "bash"]);
    expect(args.slice(-7)).toEqual(["team-setup", "alice", "smtp.example.com", "587", "team@example.com", "team@example.com", "true"]);
    expect(args.join(" ")).not.toContain(secret);
    expect(args.join(" ")).not.toContain('pa"ss');
    expect(exec?.input.slice(0, 2)).toEqual([secret, 'pa"ss\\word']);
    expect(restart?.args.slice(-4)).toEqual(["up", "-d", "--wait", "sync-server"]);
    // 0000158 AC-3: an older realm gets the invitation email too.
    expect(args.join(" ")).toContain("emailTheme=eventstorming");
    // 0000164 AC-1: an older realm gets the sign-in theme too.
    expect(args.join(" ")).toContain("loginTheme=eventstorming");
    // 0000229 REQ-005 AC-2: the set-up role, username edits, and the user profile, which arrives as the third line.
    expect(args.join(" ")).toContain("board-guest account-setup");
    expect(args.join(" ")).toContain("editUsernameAllowed=true");
    expect(args.join(" ")).toContain("update users/profile");
    const profile = JSON.parse(readFileSync(path.join(server, "user-profile.json"), "utf8"));
    expect(JSON.parse(exec?.input[2] ?? "")).toEqual(profile);
  });

  it("AC-3: skips the mail settings while SMTP_HOST is empty", () => {
    expect(teamSetup(["alice"]).status).toBe(0);
    expect(parsed()[0]?.args.slice(-7)).toEqual(["team-setup", "alice", "", "587", "", "", "true"]);
  });
});

describe("0000209 REQ-001 proximity-setup.sh, for a running realm (ADR-0213)", () => {
  // A stand-in for docker records each call and its input, and answers with FAKE_RESULT, as Keycloak would.
  const bin = path.join(dir, "proximity-bin");
  const calls = path.join(dir, "proximity-calls");
  const settings = path.join(dir, "proximity-settings");
  const OTHER = "made-by-setup-keycloak-0123456789abcdef";
  beforeAll(() => {
    mkdirSync(bin);
    writeFileSync(
      path.join(bin, "docker"),
      `#!/bin/sh\n${QUIET_CHECKS}{ echo CALL; for a in "$@"; do printf 'ARG %s' "$a" | tr '\\n' ' '; echo; done; echo INPUT; [ -t 0 ] || cat; } >>"${calls}"\necho "$FAKE_RESULT"\n`,
      { mode: 0o755 },
    );
  });
  /** Copies the settings of setup.sh, changes some lines, and runs the script on the copy. */
  const proximitySetup = (result: string, change: (text: string) => string = (text) => text, args: string[] = [], file = settings) => {
    if (file === settings) writeFileSync(settings, change(read()), { mode: 0o600 });
    rmSync(calls, { force: true });
    return spawnSync(path.join(server, "proximity-setup.sh"), args, {
      encoding: "utf8",
      // The fake docker can't answer the contract check of compose.sh up, which repo/check-proximity.test.ts covers.
      env: { PATH: `${bin}:${PATH}`, HOME, SETTINGS_FILE: file, FAKE_RESULT: result, PROXIMITY_CHECK: "skip" },
    });
  };
  const calledArgs = () =>
    readFileSync(calls, "utf8")
      .split(/^CALL\n/m)
      .filter(Boolean)
      .map((call) => {
        const [head = "", input = ""] = call.split(/^INPUT\n/m);
        return { args: head.split("\n").filter(Boolean).map((line) => line.replace(/^ARG /, "")), input: input.split("\n") };
      });
  const secretOf = (text: string) => text.match(/^PROXIMITY_CLIENT_SECRET=(.*)$/m)?.[1];
  const empty = (text: string) => text.replace(/^PROXIMITY_CLIENT_SECRET=.*$/m, "PROXIMITY_CLIENT_SECRET=");
  const missing = (text: string) => text.replace(/^PROXIMITY_CLIENT_SECRET=.*\n/m, "");

  it("refuses an argument and calls nothing", () => {
    const { status, stderr } = proximitySetup("kept", undefined, ["alice"]);
    expect(status).toBe(2);
    expect(stderr).toContain("Usage");
    expect(() => readFileSync(calls)).toThrow();
  });

  it("refuses a server with no settings and calls nothing", () => {
    const { status, stderr } = proximitySetup("kept", undefined, [], path.join(dir, "no-settings"));
    expect(status).toBe(2);
    expect(stderr).toContain("setup.sh");
    expect(() => readFileSync(calls)).toThrow();
  });

  it("AC-2: hands both secrets to Keycloak through the input only, and gives the client no right of the realm", () => {
    const { status, stderr } = proximitySetup("kept");
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const secret = secretOf(read()) ?? "";
    const all = calledArgs();
    // One call into Keycloak, and no restart while PROXIMITY_PUBLIC_URL is empty.
    expect(all).toHaveLength(1);
    const args = all[0]?.args ?? [];
    expect(args.slice(args.indexOf("exec"), args.indexOf("exec") + 4)).toEqual(["exec", "-T", "identity", "bash"]);
    expect(args.join(" ")).not.toContain(secret);
    expect(all[0]?.input.slice(0, 2)).toEqual([secret, secret]);
    const script = args.join(" ");
    // One call makes the client with its secret and its mapper. Each run then makes sure of the scope, the mapper, and no role.
    for (const part of ['\\"clientId\\":\\"event-storming-backend\\"', '\\"serviceAccountsEnabled\\":true', '\\"publicClient\\":false', '\\"protocolMappers\\"', "-s fullScopeAllowed=false", "remove-roles", "proximity-chat", "clientId=canvas-web"]) {
      expect(script, part).toContain(part);
    }
    expect(script.match(/kcadm create clients -r/g)).toHaveLength(1);
    // The Keycloak image may lack grep, so the script inside the container uses none (0000209).
    expect(script).not.toMatch(/\bgrep\b/);
    expect(script).not.toContain("add-roles");
  });

  it("AC-2: a new client takes a fresh secret, which the settings of an older server keep", () => {
    for (const change of [missing, empty]) {
      const { status, stdout, stderr } = proximitySetup("created", change);
      expect(stderr).toBe("");
      expect(status).toBe(0);
      const after = readFileSync(settings, "utf8");
      const fresh = secretOf(after) ?? "";
      expect(fresh).toMatch(/^[0-9a-f]{48}$/);
      expect(calledArgs()[0]?.input.slice(0, 2)).toEqual(["", fresh]);
      expect(after.replace(/^PROXIMITY_CLIENT_SECRET=.*\n/m, "")).toBe(missing(read()));
      expect(statSync(settings).mode & 0o777).toBe(0o600);
      expect(stdout).toContain("password manager");
      expect(stdout).not.toContain(fresh);
    }
  });

  it("AC-2: a client that exists keeps its secret, and empty settings take it", () => {
    const { status, stdout, stderr } = proximitySetup(`adopt ${OTHER}`, empty);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    expect(secretOf(readFileSync(settings, "utf8"))).toBe(OTHER);
    expect(stdout).not.toContain(OTHER);
    expect(stdout).toContain("exists");
  });

  it("AC-2: a matching secret changes nothing", () => {
    expect(proximitySetup("kept").status).toBe(0);
    expect(readFileSync(settings, "utf8")).toBe(read());
  });

  it("AC-2: a secret that differs from the client's stops the script, changes nothing, and says which to keep", () => {
    const { status, stdout, stderr } = proximitySetup("differs");
    expect(status).toBe(3);
    expect(readFileSync(settings, "utf8")).toBe(read());
    expect(stderr).toContain("To keep the secret in Keycloak, empty PROXIMITY_CLIENT_SECRET");
    expect(stderr + stdout).not.toContain(secretOf(read()) ?? "");
    expect(calledArgs()).toHaveLength(1);
  });

  it("refuses a run in which Keycloak gave no result", () => {
    expect(proximitySetup("").status).toBe(2);
    expect(readFileSync(settings, "utf8")).toBe(read());
  });

  it("AC-2: restarts the sync server once voice and chat are on", () => {
    const on = (text: string) => text.replace(/^PROXIMITY_PUBLIC_URL=$/m, "PROXIMITY_PUBLIC_URL=https://chat.example.com");
    expect(proximitySetup("kept", on).status).toBe(0);
    const all = calledArgs();
    expect(all).toHaveLength(2);
    expect(all[1]?.args.slice(-4)).toEqual(["up", "-d", "--wait", "sync-server"]);
  });
});

/** The settings that setup.sh wrote before 0000209: no proximity secret, no address, and no connect origins. */
const OLD_LINES = /^(?:PROXIMITY_PUBLIC_URL|PROXIMITY_CLIENT_SECRET|VITE_CONNECT_ORIGINS)=.*\n/gm;
const composeFiles = ["../../docker-compose.yml", "../coturn/compose.production.yml", "compose.server.yml"].map((file) =>
  readFileSync(path.join(server, file), "utf8"),
);
const optional = (readFileSync(path.join(server, "compose.sh"), "utf8").match(/^optional="([^"]*)"$/m)?.[1] ?? "").split(" ").filter(Boolean);

describe("0000210 REQ-001 compose.sh with a settings file from an older version", () => {
  // A stand-in for docker records the environment that compose.sh hands to Compose.
  const bin = path.join(dir, "quiet-bin");
  const calls = path.join(dir, "quiet-calls");
  beforeAll(() => {
    mkdirSync(bin);
    writeFileSync(path.join(bin, "docker"), `#!/bin/sh\nenv >"${calls}"\n`, { mode: 0o755 });
  });
  const composeSh = (settings: string, extra: Record<string, string> = {}) => {
    writeFileSync(path.join(dir, "quiet-settings"), settings, { mode: 0o600 });
    const result = spawnSync(path.join(server, "compose.sh"), ["config"], {
      encoding: "utf8",
      env: { PATH: `${bin}:${PATH}`, HOME, SETTINGS_FILE: path.join(dir, "quiet-settings"), ...extra },
    });
    expect(result.status).toBe(0);
    const env = readFileSync(calls, "utf8").split("\n").map((line) => line.split(/=(.*)/s).slice(0, 2));
    return Object.fromEntries(env.filter(([name]) => optional.includes(name ?? "")));
  };

  it("AC-2: an optional setting that the file lacks reaches Compose as an empty value", () => {
    const handed = composeSh(read().replace(OLD_LINES, ""));
    for (const name of ["PROXIMITY_PUBLIC_URL", "PROXIMITY_CLIENT_SECRET", "VITE_CONNECT_ORIGINS"]) expect(handed[name], name).toBe("");
  });

  it("AC-2: a value in the file or the shell wins", () => {
    // Compose reads the file itself, so compose.sh hands over nothing that the file holds.
    const on = read().replace(/^PROXIMITY_PUBLIC_URL=$/m, "PROXIMITY_PUBLIC_URL=https://chat.example.com");
    expect(composeSh(on)).not.toHaveProperty("PROXIMITY_PUBLIC_URL");
    expect(composeSh(read().replace(OLD_LINES, ""), { PROXIMITY_PUBLIC_URL: "https://chat.example.com" }).PROXIMITY_PUBLIC_URL).toBe("https://chat.example.com");
  });

  it("AC-2: compose.sh fills every optional setting of setup.sh, and nothing that the files require", () => {
    const required = new Set(composeFiles.flatMap((text) => [...text.matchAll(/\$\{(\w+):\?/g)].map((match) => match[1])));
    const written = [...read().matchAll(/^(\w+)=/gm)].map((match) => match[1]!);
    // A setting with a default that is not empty in the server's own files never needs a value from compose.sh.
    // docker-compose.yml gives development defaults, which those files replace.
    const withDefault = new Set(composeFiles.slice(1).flatMap((text) => [...text.matchAll(/\$\{(\w+):-[^}]/g)].map((match) => match[1])));
    expect(optional.sort()).toEqual(written.filter((name) => !required.has(name) && !withDefault.has(name)).sort());
  });

  it("AC-3: each bare ${NAME} in the Compose files names a setting that the files require or that compose.sh fills", () => {
    const required = new Set(composeFiles.flatMap((text) => [...text.matchAll(/\$\{(\w+):\?/g)].map((match) => match[1])));
    const bare = composeFiles.flatMap((text) => [...text.matchAll(/\$\{(\w+)\}/g)].map((match) => match[1]!));
    expect(bare.length).toBeGreaterThan(0);
    for (const name of bare) expect(required.has(name) || optional.includes(name), name).toBe(true);
  });
});

describe("0000210 REQ-003 compose.sh before an update that moves the network", () => {
  // A stand-in for docker answers as a running stack would, from FAKE_* values, and records each compose call.
  const bin = path.join(dir, "network-bin");
  const calls = path.join(dir, "network-calls");
  const NET = "f00d";
  beforeAll(() => {
    mkdirSync(bin);
    writeFileSync(
      path.join(bin, "docker"),
      [
        "#!/bin/sh",
        'case "$1 $2" in',
        `  "network inspect") [ -n "$FAKE_SUBNET" ] || exit 1; case "$*" in *Subnet*) echo "$FAKE_SUBNET " ;; *) echo ${NET} ;; esac ;;`,
        '  "ps --quiet") for c in $FAKE_CONTAINERS; do echo "$c"; done ;;',
        '  inspect*) eval "echo \\"\\$FAKE_ON_$(echo "$4" | tr - _)\\"" ;;',
        `  compose*) echo "$*" >>"${calls}" ;;`,
        "esac",
      ].join("\n") + "\n",
      { mode: 0o755 },
    );
  });
  const composeSh = (args: string[], fake: Record<string, string>) => {
    rmSync(calls, { force: true });
    return spawnSync(path.join(server, "compose.sh"), args, {
      encoding: "utf8",
      env: { PATH: `${bin}:${PATH}`, HOME, SETTINGS_FILE: path.join(dir, "settings"), ...fake },
    });
  };
  const composeCalled = () => {
    try {
      return readFileSync(calls, "utf8");
    } catch {
      return "";
    }
  };
  const SUBNET = readFileSync(path.join(server, "compose.server.yml"), "utf8").match(/- subnet: (\S+)/)?.[1] ?? "";

  it("AC-1: a network on the old subnet stops the update, names the down, and runs no compose command", () => {
    const { status, stderr } = composeSh(["up", "-d", "--build", "--wait"], { FAKE_SUBNET: "172.18.0.0/16" });
    expect(status).toBe(4);
    expect(stderr).toContain(`uses 172.18.0.0/16, and this version needs ${SUBNET}`);
    expect(stderr).toContain("Run deploy/server/compose.sh down, then run this command again. A down keeps the volumes");
    expect(composeCalled()).toBe("");
  });

  it("AC-1: a container left on an older network stops the update, also when the network is new", () => {
    const { status, stderr } = composeSh(["up", "-d"], {
      FAKE_SUBNET: SUBNET,
      FAKE_CONTAINERS: "web db",
      FAKE_ON_web: `es_default=${NET} `,
      FAKE_ON_db: "es_default=0ld ",
    });
    expect(status).toBe(4);
    expect(stderr).toContain("a running container is on an older network");
    expect(composeCalled()).toBe("");
  });

  it.each([
    ["no stack yet", {}],
    ["a stack on the right network", { FAKE_SUBNET: SUBNET, FAKE_CONTAINERS: "web cert", FAKE_ON_web: `es_default=${NET} `, FAKE_ON_cert: "none=n0ne " }],
  ])("AC-2: %s goes ahead", (_name, fake: Record<string, string>) => {
    const { status } = composeSh(["up", "-d"], fake);
    expect(status).toBe(0);
    expect(composeCalled()).toMatch(/ up -d\n$/);
  });

  it("AC-2: a command other than up never checks, so a down still runs on the old network", () => {
    const { status } = composeSh(["down"], { FAKE_SUBNET: "172.18.0.0/16" });
    expect(status).toBe(0);
    expect(composeCalled()).toMatch(/ down\n$/);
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
    // The proximity service runs as a project of its own and publishes the audio ports of LiveKit (ADR-0213).
    for (const port of ["tcp 7881", "udp 7882"]) compose.add(port);
    const terraform = readFileSync(path.join(server, "../aws/main.tf"), "utf8");
    const firewall = [...terraform.matchAll(/\{ protocol = "(\w+)", from = (\d+), to = (\d+) \}/g)].map(([, protocol, from, to]) =>
      from === to ? `${protocol} ${from}` : `${protocol} ${from}-${to}`,
    );
    expect(firewall.sort()).toEqual([...compose].sort());
    const guide = readFileSync(path.join(server, "README.md"), "utf8");
    for (const port of ["80", "443", "3478", "5349", "49160 to 49200", "7881", "7882"]) expect(guide).toContain(`| ${port} |`);
  });

  it("0000156 REQ-001 AC-2: Keycloak and the sync server share the team secret, inside Docker", () => {
    const env = (name: string) => (merged.services[name] as { environment?: Record<string, string> }).environment ?? {};
    const secret = read().match(/^TEAM_CLIENT_SECRET=(\w+)$/m)?.[1];
    expect(secret).toBeTruthy();
    expect(env("identity").TEAM_CLIENT_SECRET).toBe(secret);
    expect(env("sync-server")).toMatchObject({ TEAM_CLIENT_SECRET: secret, KEYCLOAK_URL: "http://identity:8080" });
    expect(merged.services).not.toHaveProperty("mailpit");
  });

  it("0000209 REQ-001 AC-3: Keycloak reads the proximity secret, and the sync server keeps voice and chat off until the address is set", () => {
    const env = (name: string) => (merged.services[name] as { environment?: Record<string, string> }).environment ?? {};
    const secret = read().match(/^PROXIMITY_CLIENT_SECRET=(\w+)$/m)?.[1];
    expect(secret).toBeTruthy();
    expect(env("identity").PROXIMITY_CLIENT_SECRET).toBe(secret);
    for (const name of ["PROXIMITY_PUBLIC_URL", "PROXIMITY_URL", "PROXIMITY_TOKEN_URL", "PROXIMITY_CLIENT_ID", "PROXIMITY_CLIENT_SECRET"]) {
      expect(env("sync-server")[name] ?? "", name).toBe("");
    }
    // The monitor leaves the proximity service alone while voice and chat are off.
    expect(env("offsite").PROXIMITY_CHECK ?? "").toBe("");
    writeFileSync(path.join(dir, "voice-on"), read().replace(/^PROXIMITY_PUBLIC_URL=$/m, "PROXIMITY_PUBLIC_URL=https://chat.example.com"), { mode: 0o600 });
    const { status, stdout } = run("compose.sh", ["config", "--format", "json"], "voice-on");
    expect(status).toBe(0);
    const services = (JSON.parse(stdout) as { services: Record<string, { environment?: Record<string, string> }> }).services;
    expect(services.offsite?.environment?.PROXIMITY_CHECK).toBe("https://chat.example.com/api/v1/me");
    const on = services["sync-server"]?.environment;
    expect(on).toMatchObject({
      PROXIMITY_PUBLIC_URL: "https://chat.example.com",
      PROXIMITY_URL: "http://proximity-server:1300",
      PROXIMITY_TOKEN_URL: "http://identity:8080/realms/eventstorming/protocol/openid-connect/token",
      PROXIMITY_CLIENT_ID: "event-storming-backend",
      PROXIMITY_CLIENT_SECRET: secret,
    });
  });

  it("0000210 REQ-001 AC-1: a settings file from before 0000209 gives no warning, and keeps voice and chat off", () => {
    writeFileSync(path.join(dir, "old"), read().replace(OLD_LINES, ""), { mode: 0o600 });
    const { status, stdout, stderr } = run("compose.sh", ["config", "--format", "json"], "old");
    expect(stderr).not.toContain("is not set");
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const services = (JSON.parse(stdout) as { services: Record<string, { environment?: Record<string, string> }> }).services;
    for (const name of ["PROXIMITY_PUBLIC_URL", "PROXIMITY_URL", "PROXIMITY_TOKEN_URL", "PROXIMITY_CLIENT_ID", "PROXIMITY_CLIENT_SECRET"]) {
      expect(services["sync-server"]?.environment?.[name] ?? "", name).toBe("");
    }
    expect(services.offsite?.environment?.PROXIMITY_CHECK ?? "").toBe("");
  });

  it("0000158 REQ-001 AC-3: Keycloak reads the EventStorming email theme", () => {
    const volumes = (merged.services.identity as { volumes?: { source: string; target: string; read_only?: boolean }[] }).volumes ?? [];
    const mount = volumes.find((volume) => volume.target === "/opt/keycloak/themes/eventstorming");
    expect(mount?.source).toMatch(/deploy\/keycloak\/themes\/eventstorming$/);
    expect(mount?.read_only).toBe(true);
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
