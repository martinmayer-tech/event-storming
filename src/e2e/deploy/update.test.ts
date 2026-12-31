// 0000226 REQ-001: update.sh updates the app, checks it, and rolls back to the old version on a failed check (ADR-0226).
// A real git checkout with an origin holds stand-ins for compose.sh, restore.sh, and check-proximity.sh.
// `pnpm rehearse:ops` runs the real scripts.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = path.resolve(import.meta.dirname, "../../../deploy/server/update.sh");
const BACKUP = "20261231T090000Z";
const SECRET = "update-test-password";

const STANDINS = {
  // The databases hold the migrations of the last version that started, in $STATE/db.
  "compose.sh": [
    'echo "compose $*" >>"$LOG"',
    'case "$*" in',
    '  "exec -T backup sh /backup.sh now") echo "$BACKUP_NAME"; cp "$STATE/db" "$STATE/backup-db"; exit "${BACKUP_STATUS:-0}" ;;',
    '  "exec -T postgres psql"*) cat "$STATE/db" ;;',
    // A new version migrates first, and its services then fail their health checks when BROKEN exists.
    '  up*) cat MIGRATIONS >"$STATE/db"; [ ! -f BROKEN ] || exit 1; git rev-parse --short=7 HEAD >"$STATE/running" ;;',
    '  "exec -T sync-server"*) cat "$STATE/running" ;;',
    '  "exec -T offsite sh /offsite.sh check") [ -z "$OFFSITE_FAIL" ] ;;',
    '  build) [ -z "$BUILD_FAIL" ] ;;',
    "esac",
  ].join("\n"),
  "restore.sh": 'echo "restore $*" >>"$LOG"; cp "$STATE/backup-db" "$STATE/db"',
  "check-proximity.sh": 'echo "proximity $*" >>"$LOG"; exit "${PROXIMITY_STATUS:-3}"',
};

let dir: string;
const at = (...parts: string[]) => path.join(dir, ...parts);
const gitEnv = {
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.test",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.test",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, ...gitEnv } }).trim();
const log = () => (existsSync(at("log")) ? readFileSync(at("log"), "utf8") : "");
const record = () => readFileSync(at("settings", "last-update.txt"), "utf8");
const head = () => git(at("server"), "rev-parse", "HEAD");

/** Adds a commit on the branch of the source, with the files given. */
function commit(branch: string, from: string, files: Record<string, string>) {
  git(at("source"), "checkout", "--quiet", "-B", branch, from);
  for (const [name, body] of Object.entries(files)) writeFileSync(at("source", name), body);
  git(at("source"), "add", "-A");
  git(at("source"), "commit", "--quiet", "-m", branch);
  return git(at("source"), "rev-parse", "HEAD");
}

let first: string;
const commits: Record<string, string> = {};

function update(args: string[] = [], settings: Record<string, string> = {}) {
  return spawnSync(path.join(at("server"), "deploy/server/update.sh"), args, {
    cwd: at("server"),
    encoding: "utf8",
    env: {
      ...process.env,
      ...gitEnv,
      LOG: at("log"),
      STATE: at("state"),
      BACKUP_NAME: BACKUP,
      SETTINGS_FILE: at("settings", "env"),
      UPDATE_CHECK_TRIES: "1",
      UPDATE_CHECK_PAUSE: "0",
      ...settings,
    },
  });
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "es-update-"));
  for (const name of ["source/deploy/server", "state", "settings"]) mkdirSync(at(name), { recursive: true });
  copyFileSync(script, at("source/deploy/server/update.sh"));
  for (const [name, body] of Object.entries(STANDINS)) writeFileSync(at("source/deploy/server", name), `#!/bin/sh\n${body}\n`);
  for (const name of ["update.sh", ...Object.keys(STANDINS)]) chmodSync(at("source/deploy/server", name), 0o755);
  writeFileSync(at("source", "MIGRATIONS"), "12\n");
  writeFileSync(at("settings", "env"), `POSTGRES_PASSWORD=${SECRET}\n`);
  git(at("source"), "init", "--quiet", "--initial-branch", "main");
  git(at("source"), "add", "-A");
  git(at("source"), "commit", "--quiet", "-m", "first");
  first = git(at("source"), "rev-parse", "HEAD");
  git(at("source"), "branch", "old");
  git(dir, "clone", "--quiet", at("source"), at("server"));
  writeFileSync(at("state", "db"), "12\n");
  writeFileSync(at("state", "running"), `${first.slice(0, 7)}\n`);
  commits.good = commit("main", first, { CHANGE: "a fix\n" });
  commits.broken = commit("broken", commits.good, { BROKEN: "yes\n" });
  commits.schema = commit("schema", commits.good, { BROKEN: "yes\n", MIGRATIONS: "13\n" });
  git(at("source"), "checkout", "--quiet", "main");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("0000226 REQ-001 update.sh", () => {
  it("AC-1: moves to the newer commit after a backup, checks it, and records the result", () => {
    const { status, stdout, stderr } = update();
    expect(stderr).not.toContain("refused");
    expect(status).toBe(0);
    expect(head()).toBe(commits.good);
    // The checkout stays on its branch, so a later git pull still works.
    expect(git(at("server"), "symbolic-ref", "--short", "HEAD")).toBe("main");
    expect(stdout).toContain(`Updated from ${first.slice(0, 7)} to ${commits.good!.slice(0, 7)}. Backup ${BACKUP} holds the data from before.`);
    const calls = log().split("\n");
    expect(calls.indexOf("compose exec -T backup sh /backup.sh now")).toBeLessThan(calls.findIndex((line) => line.startsWith("compose up")));
    expect(log()).toContain(`proximity ${commits.good}`);
    expect(log()).toContain("compose exec -T offsite sh /offsite.sh check");
    expect(record()).toMatch(new RegExp(`^result=updated\nprevious=${first}\ntarget=${commits.good}\nbackup=${BACKUP}\nmigrations=12\nat=\\S+Z\n$`));
  });

  it("AC-2: a version whose services fail goes back to the old commit, keeps the data, and ends with 6", () => {
    const { status, stderr } = update(["origin/broken"]);
    expect(status).toBe(6);
    expect(head()).toBe(first);
    expect(git(at("server"), "symbolic-ref", "--short", "HEAD")).toBe("main");
    expect(readFileSync(at("state", "running"), "utf8").trim()).toBe(first.slice(0, 7));
    expect(log()).not.toContain("restore ");
    expect(stderr).toContain(`Rolled back to ${first.slice(0, 7)}, because ${commits.broken!.slice(0, 7)} failed its checks. Data restored: no.`);
    expect(record()).toMatch(/^result=rolled-back\n[\s\S]*restored=no\n/);
  });

  it("AC-2: a failed version that changed the schema gets the backup restored before the old version starts", () => {
    const { status } = update(["origin/schema"]);
    expect(status).toBe(6);
    expect(head()).toBe(first);
    const calls = log().split("\n");
    const restore = calls.indexOf(`restore ${BACKUP}`);
    expect(restore).toBeGreaterThan(0);
    expect(restore).toBeLessThan(calls.lastIndexOf(calls.find((line) => line.startsWith("compose up"))!));
    expect(readFileSync(at("state", "db"), "utf8").trim()).toBe("12");
    expect(record()).toContain(`restored=yes, from ${BACKUP}`);
  });

  it("AC-2: the rollback never moves the proximity service, and starts the old version without the contract check", () => {
    update(["origin/broken"]);
    expect(log()).not.toMatch(/proximity\.|\/srv\/proximity/);
    expect(readFileSync(at("server/deploy/server/update.sh"), "utf8")).not.toContain("/srv/proximity");
    expect(readFileSync(at("server/deploy/server/update.sh"), "utf8")).toContain("export PROXIMITY_CHECK=skip");
  });

  it("ends with 7 and names the backup when the old version fails too", () => {
    const { status, stderr } = update(["origin/broken"], { BUILD_FAIL: "1" });
    expect(status).toBe(7);
    expect(stderr).toContain(`Follow the guide's undo with backup ${BACKUP}.`);
    expect(record()).toMatch(/^result=rollback-failed\n/);
  });

  it("says so and changes nothing when the server already runs the target", () => {
    const { status, stdout } = update([first]);
    expect(status).toBe(0);
    expect(stdout).toContain("Nothing to update.");
    expect(log()).toBe("");
  });

  it.each([
    ["changed tracked files", () => writeFileSync(at("server", "MIGRATIONS"), "99\n"), [], {}, "tracked files have changed"],
    ["an older target", () => git(at("server"), "pull", "--quiet", "--ff-only"), ["origin/old"], {}, "is not newer than the running version"],
    ["a ref that names no commit", () => {}, ["origin/nothing"], {}, "names no commit"],
    ["a proximity service that misses the target", () => {}, [], { PROXIMITY_STATUS: "2" }, "Update the service first"],
    ["a backup whose drill failed", () => {}, [], { BACKUP_STATUS: "3" }, "did not pass its restore drill"],
    ["a failed backup", () => {}, [], { BACKUP_STATUS: "1" }, "the backup failed"],
  ])("AC-3: refuses %s with 2, and starts nothing", (_name, arrange, args, settings, reason) => {
    arrange();
    const before = head();
    const { status, stderr } = update(args, settings);
    expect(stderr).toContain(reason);
    expect(status).toBe(2);
    expect(head()).toBe(before);
    expect(log()).not.toMatch(/^compose (up|build)/m);
  });

  it("prints no value of the settings", () => {
    for (const args of [[], ["origin/broken"], ["origin/schema"]]) {
      const { stdout, stderr } = update(args);
      expect(stdout + stderr).not.toContain(SECRET);
      git(at("server"), "reset", "--quiet", "--hard", first);
    }
  });
});
