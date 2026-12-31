// 0000226 REQ-002: rebuild.sh brings a new server back from the settings file and a backup (ADR-0227).
// A git checkout holds stand-ins for compose.sh and restore.sh. `pnpm rehearse:ops` runs the real scripts and times them.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = path.resolve(import.meta.dirname, "../../../deploy/server/rebuild.sh");
const OLDER = "20261230T080000Z";
const NEWEST = "20261231T080000Z";
const PASSWORD = "rebuild-test-password";

const STANDINS = {
  // The databases are empty until restore.sh fills $STATE. The backup container sees $BACKUPS as /backups.
  "compose.sh": [
    'echo "compose $*" >>"$LOG"',
    "for last; do :; done",
    'case "$*" in',
    '  "exec -T postgres psql"*) [ -n "$LIVE" ] && { echo "$LIVE"; exit 0; }; [ -f "$STATE/canvases" ] && cat "$STATE/canvases" ;;',
    '  "exec -T identity-db psql"*) cat "$STATE/users" ;;',
    '  *"grep -qx result=passed"*) grep -qx result=passed "$BACKUPS/${last##*/}" 2>/dev/null ;;',
    '  *"backup /drill.sh"*) record=$BACKUPS/${last##*/}; [ -z "$DRILL_FAIL" ] || { echo result=failed >"$record"; exit 1; }; printf "result=passed\\ncanvases=2\\nusers=3\\n" >"$record" ;;',
    '  "exec -T backup cat"*) cat "$BACKUPS/${last##*/}" ;;',
    '  "exec -T sync-server"*) git rev-parse --short=7 HEAD ;;',
    '  "exec -T offsite sh /offsite.sh check") [ -z "$OFFSITE_FAIL" ] ;;',
    '  build) [ -z "$BUILD_FAIL" ] ;;',
    "esac",
  ].join("\n"),
  "restore.sh": 'echo "restore $*" >>"$LOG"; echo "${RESTORED_CANVASES:-2}" >"$STATE/canvases"; echo 3 >"$STATE/users"',
};

let dir: string;
const at = (...parts: string[]) => path.join(dir, ...parts);
const gitEnv = { GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.test", GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.test", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const git = (...args: string[]) => execFileSync("git", args, { cwd: at("server"), encoding: "utf8", env: { ...process.env, ...gitEnv } }).trim();
const log = () => (existsSync(at("log")) ? readFileSync(at("log"), "utf8") : "");

function rebuild(args: string[] = [], settings: Record<string, string> = {}) {
  return spawnSync(path.join(at("server"), "deploy/server/rebuild.sh"), args, {
    encoding: "utf8",
    env: { ...process.env, LOG: at("log"), STATE: at("state"), BACKUPS: at("data", "backups"), SETTINGS_FILE: at("env"), REBUILD_CHECK_TRIES: "1", REBUILD_CHECK_PAUSE: "0", ...settings },
  });
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "es-rebuild-"));
  for (const name of ["server/deploy/server", "state", "data/backups"]) mkdirSync(at(name), { recursive: true });
  copyFileSync(script, at("server/deploy/server/rebuild.sh"));
  for (const [name, body] of Object.entries(STANDINS)) writeFileSync(at("server/deploy/server", name), `#!/bin/sh\n${body}\n`);
  for (const name of ["rebuild.sh", ...Object.keys(STANDINS)]) chmodSync(at("server/deploy/server", name), 0o755);
  git("init", "--quiet");
  git("add", "-A");
  git("commit", "--quiet", "-m", "first");
  // The settings of the old server, with its folders, of which only the backups came along.
  writeFileSync(at("env"), [`BACKUP_DIR=${at("data", "backups")}`, `TURN_TLS_DIR=${at("data", "turn-tls")}`, `OFFSITE_DIR=${at("data", "offsite")}`, `POSTGRES_PASSWORD=${PASSWORD}`, ""].join("\n"));
  for (const stamp of [OLDER, NEWEST]) for (const part of ["canvas", "identity"]) writeFileSync(at("data", "backups", `${stamp}-${part}.dump`), "dump");
  // A later backup whose second file never arrived.
  writeFileSync(at("data", "backups", "20261231T090000Z-canvas.dump"), "dump");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("0000226 REQ-002 rebuild.sh", () => {
  it("AC-1: restores the newest complete backup into a new server, after its drill, and checks the counts", () => {
    const { status, stdout, stderr } = rebuild();
    expect(stderr).not.toContain("Rebuild failed");
    expect(status).toBe(0);
    expect(stdout).toMatch(new RegExp(`^Rebuilt from backup ${NEWEST} in \\d+ seconds, with 2 canvases and 3 people\\.\\n$`));
    const calls = log().split("\n");
    const order = ["compose up -d --wait postgres identity-db", "compose build", `/drill.sh /backups/${NEWEST}-canvas.dump`, `restore ${NEWEST}`, "compose up -d --wait --wait-timeout 600"];
    const found = order.map((part) => calls.findIndex((line) => line.includes(part)));
    expect(found.every((index) => index >= 0)).toBe(true);
    expect([...found].sort((a, b) => a - b)).toEqual(found);
    // The folders of the settings exist, and coturn can enter its own.
    expect(statSync(at("data", "turn-tls")).mode & 0o777).toBe(0o755);
    expect(existsSync(at("data", "offsite"))).toBe(true);
  });

  it("AC-1: skips the drill of a backup that passed it, and takes the backup named", () => {
    writeFileSync(at("data", "backups", `${OLDER}-drill.txt`), "result=passed\ncanvases=2\nusers=3\n");
    const { status, stdout } = rebuild([OLDER]);
    expect(status).toBe(0);
    expect(stdout).toContain(`Rebuilt from backup ${OLDER}`);
    expect(log()).not.toContain("/drill.sh");
  });

  it("AC-2: warns when it takes longer than the target", () => {
    const { status, stderr } = rebuild([], { REBUILD_TARGET_SECONDS: "-1" });
    expect(status).toBe(0);
    expect(stderr).toContain("Warning: the rebuild took over the target of -1 seconds.");
  });

  it("AC-3: refuses a server whose database holds canvases, and builds and restores nothing", () => {
    const { status, stderr } = rebuild([], { LIVE: "4" });
    expect(status).toBe(2);
    expect(stderr).toContain("the canvas database holds 4 canvases");
    expect(log()).not.toMatch(/^(compose build|restore )/m);
  });

  it.each([
    ["no settings", () => rmSync(at("env")), [], "no settings at"],
    ["a bad backup name", () => {}, ["latest"], "usage"],
    ["a backup that lacks a file", () => {}, ["20261231T090000Z"], "lacks a file of backup 20261231T090000Z"],
    ["an empty backup folder", () => rmSync(at("data", "backups"), { recursive: true }), [], "holds no backup with both files"],
  ])("refuses %s with 2", (_name, arrange, args, reason) => {
    arrange();
    const { status, stderr } = rebuild(args);
    expect(stderr).toContain(reason);
    expect(status).toBe(2);
    expect(log()).toBe("");
  });

  it.each([
    ["the drill fails", { DRILL_FAIL: "1" }, "did not pass its restore drill. Pick an older backup."],
    ["the images do not build", { BUILD_FAIL: "1" }, "the images did not build"],
    ["a public address gives no answer", { OFFSITE_FAIL: "1" }, "the app gave no good answer"],
    ["the restored canvases differ from the drill", { RESTORED_CANVASES: "1" }, "the server holds 1 canvases, and backup"],
  ])("fails with 1 and names the step when %s", (_name, settings, reason) => {
    const { status, stdout, stderr } = rebuild([], settings);
    expect(stderr).toContain(reason);
    expect(status).toBe(1);
    expect(stdout + stderr).not.toContain(PASSWORD);
  });
});
