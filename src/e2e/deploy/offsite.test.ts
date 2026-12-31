// 0000150 REQ-001: the script that encrypts backups, copies them to Azure Storage, and calls a monitor (ADR-0167).
// Stand-ins replace `age`, `rclone`, and `curl`. `pnpm rehearse` runs the real tools.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = path.resolve(import.meta.dirname, "../../../deploy/server/offsite.sh");
const STAMP = "20261220T030000Z";
const FILES = [`${STAMP}-canvas.dump`, `${STAMP}-identity.dump`];
const TOOLS = {
  age: 'while [ "$1" != --output ]; do shift; done; { echo sealed; cat "$3"; } >"$2"',
  md5sum: 'cksum <"$1" | tr " " -',
  rclone: [
    "case $1 in",
    'copyto) shift; while [ $# -gt 2 ]; do shift; done; [ -z "$AZURE_DOWN" ] && cp "$1" "$AZURE/$(basename "$2")" ;;',
    'md5sum) if [ -n "$AZURE_DAMAGE" ]; then echo "0 x"; else cksum <"$AZURE/$(basename "$2")" | tr " " -; fi ;;',
    'lsf) [ -z "$AZURE_DOWN" ] || exit 1; for a; do case $a in /*) want=${a#/} ;; esac; done; if [ -f "$AZURE/$want" ]; then echo "$want"; fi ;;',
    "esac",
  ].join("\n"),
  // A call that asks for the status code gets PROXIMITY_CODE, and fails when the service is down (0000209).
  curl: 'case "$*" in *--config*) cat >>"$CALLS" ;; *http_code*) echo "$*" >>"$PROXIMITY_CALLS"; [ -z "$PROXIMITY_DOWN" ] || { printf 000; exit 7; }; printf %s "${PROXIMITY_CODE:-401}" ;; *) [ -z "$APP_DOWN" ] ;; esac',
};

let dir: string;
const at = (...parts: string[]) => path.join(dir, ...parts);
const azure = () => readdirSync(at("azure")).sort();
const calls = () => (existsSync(at("calls")) ? readFileSync(at("calls"), "utf8") : "");

function round(settings: Record<string, string> = {}) {
  return spawnSync("sh", [script, "once"], {
    encoding: "utf8",
    env: {
      PATH: `${at("bin")}:${process.env.PATH}`,
      BACKUPS: at("backups"),
      STATE: at("state"),
      AZURE: at("azure"),
      CALLS: at("calls"),
      PROXIMITY_CALLS: at("proximity-calls"),
      CHECKS: "https://canvas.example.com/",
      OFFSITE_ACCOUNT: "examplebackups",
      OFFSITE_CONTAINER: "backups",
      OFFSITE_RECIPIENT: `age1${"q".repeat(58)}`,
      HEARTBEAT_URL: "https://monitor.example.com/secret",
      ...settings,
    },
  });
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "es-offsite-"));
  for (const name of ["bin", "backups", "azure", "state"]) mkdirSync(at(name));
  for (const [name, body] of Object.entries(TOOLS)) {
    writeFileSync(at("bin", name), `#!/bin/sh\n${body}\n`);
    chmodSync(at("bin", name), 0o755);
  }
  for (const name of FILES) writeFileSync(at("backups", name), name);
  passDrill(STAMP);
});

/** The record that drill.sh writes after a restore drill (ADR-0214). */
function passDrill(stamp: string, result = "passed") {
  writeFileSync(at("backups", `${stamp}-drill.txt`), `result=${result}\ncanvases=1\n`);
}
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("req-001-azure-backup copies (0000150)", () => {
  it("AC-1: both files arrive encrypted, once, and the monitor gets its call", () => {
    const first = round();
    expect(first.stderr).toBe("");
    expect(first.status).toBe(0);
    expect(azure()).toEqual(FILES.map((name) => `${name}.age`));
    expect(readFileSync(at("azure", `${FILES[0]}.age`), "utf8")).toMatch(/^sealed/);
    expect(readdirSync(at("state/staging"))).toEqual([]);
    expect(calls()).toBe('url = "https://monitor.example.com/secret"\n');
    expect(round().stdout).toBe("");
  });

  it.each([
    ["no public key", { OFFSITE_RECIPIENT: "" }],
    ["a secret key in its place", { OFFSITE_RECIPIENT: "AGE-SECRET-KEY-1QQQ" }],
    ["an option in its place", { OFFSITE_RECIPIENT: "--help" }],
    ["a path as the container", { OFFSITE_CONTAINER: "../x" }],
  ])("AC-1: nothing leaves the server with %s", (_name, settings) => {
    const { status, stderr } = round(settings);
    expect(status).not.toBe(0);
    expect(stderr).not.toContain("SECRET-KEY");
    expect(azure()).toEqual([]);
    expect(calls()).toBe("");
  });

  it.each([
    ["Azure does not answer", { AZURE_DOWN: "1" }],
    ["the checksum differs", { AZURE_DAMAGE: "1" }],
  ])("AC-1: when %s, the file does not count, and the next round sends the same one", (_name, settings) => {
    expect(round(settings).status).not.toBe(0);
    expect(calls()).toBe("");
    const staged = readFileSync(at("state/staging", `${FILES[0]}.age`), "utf8");
    expect(round().status).toBe(0);
    expect(readFileSync(at("azure", `${FILES[0]}.age`), "utf8")).toBe(staged);
  });

  it("AC-1: a half-written file never leaves the server", () => {
    mkdirSync(at("state/staging"), { recursive: true });
    writeFileSync(at("state/staging", `${FILES[0]}.age.partial`), "half");
    expect(round().status).toBe(0);
    expect(readFileSync(at("azure", `${FILES[0]}.age`), "utf8")).toBe(`sealed\n${FILES[0]}`);
  });

  it("AC-1: the script forgets files that the server deleted", () => {
    round();
    for (const name of FILES) rmSync(at("backups", name));
    round();
    expect(readdirSync(at("state/sent"))).toEqual([]);
  });
});

describe("req-001-azure-backup monitor (0000150)", () => {
  it("AC-3: no call when the app does not answer", () => {
    expect(round({ APP_DOWN: "1" }).stderr).toContain("no good answer from https://canvas.example.com/");
    expect(calls()).toBe("");
  });

  // 0000226 REQ-003 AC-3: the limit follows the backup interval, plus 60 minutes (ADR-0228).
  it("AC-3: no call when the last backup is older than the interval plus 60 minutes", () => {
    const old = Date.now() / 1000 - 121 * 60;
    for (const name of FILES) utimesSync(at("backups", name), old, old);
    expect(round().stderr).toContain("no complete backup in the last 120 minutes");
    expect(calls()).toBe("");
  });

  it("0000226 REQ-003 AC-3: a longer interval moves the limit with it", () => {
    const old = Date.now() / 1000 - 121 * 60;
    for (const name of FILES) utimesSync(at("backups", name), old, old);
    expect(round({ INTERVAL_MINUTES: "180" }).status).toBe(0);
    expect(calls()).toContain("monitor.example.com");
    for (const name of FILES) utimesSync(at("backups", name), Date.now() / 1000 - 241 * 60, Date.now() / 1000 - 241 * 60);
    expect(round({ INTERVAL_MINUTES: "180" }).stderr).toContain("no complete backup in the last 240 minutes");
  });

  // 0000226 REQ-001: update.sh and rebuild.sh ask the public addresses only, with no copy and no heartbeat (ADR-0226).
  it("0000226 REQ-001: check asks every public address, and copies and calls nothing", () => {
    const run = (settings: Record<string, string> = {}) =>
      spawnSync("sh", [script, "check"], { encoding: "utf8", env: { PATH: `${at("bin")}:${process.env.PATH}`, BACKUPS: at("backups"), STATE: at("state"), AZURE: at("azure"), CALLS: at("calls"), PROXIMITY_CALLS: at("proximity-calls"), CHECKS: "https://canvas.example.com/", HEARTBEAT_URL: "https://monitor.example.com/secret", OFFSITE_ACCOUNT: "examplebackups", ...settings } });
    expect(run().status).toBe(0);
    expect(run({ APP_DOWN: "1" }).stderr).toContain("no good answer from https://canvas.example.com/");
    expect(run({ PROXIMITY_CHECK: "https://chat.example.com/api/v1/me", PROXIMITY_CODE: "502" }).status).not.toBe(0);
    expect(azure()).toEqual([]);
    expect(calls()).toBe("");
  });

  it("AC-3: no call when a backup misses one of its files", () => {
    rmSync(at("backups", FILES[0]!));
    expect(round().status).not.toBe(0);
    expect(calls()).toBe("");
  });

  it("0000208: no call when the newest backup failed its restore drill, even if an older one passed", () => {
    const NEWER = "20261221T030000Z";
    for (const part of ["canvas", "identity"]) writeFileSync(at("backups", `${NEWER}-${part}.dump`), part);
    passDrill(NEWER, "failed");
    expect(round().stderr).toContain(`the restore drill of ${NEWER} did not pass`);
    expect(calls()).toBe("");
    passDrill(NEWER);
    expect(round().status).toBe(0);
    expect(calls()).toContain("monitor.example.com");
  });

  it("0000208: no call when the newest backup has no drill record, with Azure on or off", () => {
    rmSync(at("backups", `${STAMP}-drill.txt`));
    expect(round().stderr).toContain(`the restore drill of ${STAMP} did not pass`);
    expect(round({ OFFSITE_ACCOUNT: "" }).status).not.toBe(0);
    expect(calls()).toBe("");
  });

  it("0000208: no call when a copy is gone from Azure, and the next round sends it again", () => {
    expect(round().status).toBe(0);
    rmSync(at("azure", `${FILES[1]}.age`));
    const missing = round();
    expect(missing.stderr).toContain(`${FILES[1]}.age is missing from Azure`);
    expect(calls().match(/monitor/g)).toHaveLength(1);
    expect(round().status).toBe(0);
    expect(azure()).toEqual(FILES.map((name) => `${name}.age`));
    expect(calls().match(/monitor/g)).toHaveLength(2);
  });

  it("0000208: a failed listing of Azure keeps the record of what was sent", () => {
    expect(round().status).toBe(0);
    // The copies of this backup went out already, so only the listing asks Azure.
    expect(round({ AZURE_DOWN: "1" }).stderr).toContain("could not list the Azure container");
    expect(readdirSync(at("state/sent")).sort()).toEqual(FILES);
  });

  it("AC-3: the monitor works with Azure turned off, and both can be off", () => {
    expect(round({ OFFSITE_ACCOUNT: "" }).status).toBe(0);
    expect(azure()).toEqual([]);
    expect(calls()).toContain("monitor.example.com");
    expect(round({ OFFSITE_ACCOUNT: "", HEARTBEAT_URL: "" }).status).toBe(0);
  });
});

describe("0000209 the monitor checks the proximity service while voice and chat are on", () => {
  const CHECK = "https://chat.example.com/api/v1/me";
  const asked = () => (existsSync(at("proximity-calls")) ? readFileSync(at("proximity-calls"), "utf8") : "");

  it("calls the monitor when the service asks for a sign-in", () => {
    expect(round({ PROXIMITY_CHECK: CHECK }).status).toBe(0);
    expect(calls()).toContain("monitor.example.com");
    expect(asked()).toContain(CHECK);
    expect(asked()).toContain("--connect-to ::proxy:");
  });

  it.each([
    ["answers 200", { PROXIMITY_CODE: "200" }, "answered 200"],
    ["answers 502", { PROXIMITY_CODE: "502" }, "answered 502"],
    ["is down", { PROXIMITY_DOWN: "1" }, "answered 000"],
  ])("makes no call when the service %s", (_name, settings, message) => {
    const { status, stderr } = round({ PROXIMITY_CHECK: CHECK, ...settings });
    expect(status).not.toBe(0);
    expect(stderr).toContain(message);
    expect(calls()).toBe("");
  });

  it("leaves the service alone while voice and chat are off", () => {
    expect(round({ PROXIMITY_DOWN: "1" }).status).toBe(0);
    expect(asked()).toBe("");
    expect(calls()).toContain("monitor.example.com");
  });
});
