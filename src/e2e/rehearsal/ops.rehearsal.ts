// 0000226: the server of deploy/server updates, rolls back a failed version, and rebuilds from a backup within the target.
// REQ-001 AC-1 and AC-2 run update.sh against two new commits of a clone (ADR-0226). REQ-002 AC-1 and AC-2 remove the
// stack, keep the settings and the backups, and time rebuild.sh (ADR-0227). In CI, REHEARSAL_COLD=1 also removes every
// image and the build cache, as on a new server. Locally it keeps them, so other projects keep theirs.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import * as Y from "yjs";
import { startStack, type Stack } from "./stack";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
/** The 20 minutes that ADR-0227 gives rebuild.sh. */
const TARGET_SECONDS = 1200;
const cold = process.env.REHEARSAL_COLD === "1";
const gitEnv = { GIT_AUTHOR_NAME: "Rehearsal", GIT_AUTHOR_EMAIL: "rehearsal@example.test", GIT_COMMITTER_NAME: "Rehearsal", GIT_COMMITTER_EMAIL: "rehearsal@example.test" };

let clone: string;
let stack: Stack | undefined;

const git = (...args: string[]) => execFileSync("git", ["-c", "core.hooksPath=/dev/null", ...args], { cwd: clone, encoding: "utf8", env: { ...process.env, ...gitEnv } }).trim();

test.beforeAll(() => {
  // A clone of the commit under test, so the rehearsal adds commits without touching the repository.
  clone = mkdtempSync(path.join(tmpdir(), "es-ops-"));
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).trim();
  execFileSync("git", ["clone", "--quiet", "--no-checkout", repoRoot, clone]);
  git("checkout", "--quiet", "-B", "main", head);
  stack = startStack(clone);
});

test.afterAll(() => {
  try {
    stack?.stop();
  } finally {
    rmSync(clone, { recursive: true, force: true });
  }
});

/** Runs a script of deploy/server in the clone and returns its code and output, also on a failure. */
function run(name: string, ...args: string[]) {
  const result = spawnSync(path.join(clone, "deploy/server", name), args, { env: { ...stack!.env, ...gitEnv }, encoding: "utf8", timeout: 1_800_000 });
  process.stderr.write(result.stderr);
  return result;
}

function counts(): string[] {
  const count = (service: string, user: string, query: string) => stack!.script("compose.sh", "exec", "-T", service, "psql", "-U", user, "-Atc", query).trim();
  return [count("postgres", "eventstorming", "select count(*) from canvas_documents"), count("identity-db", "keycloak", "select count(*) from user_entity where email like '%@example.test'")];
}

test("0000226: an update, a rollback, and a timed rebuild from a backup", async () => {
  test.setTimeout(2_700_000);
  const doc = new Y.Doc();
  doc.getMap("stickies").set("a", new Y.Map());
  const state = Buffer.from(Y.encodeStateAsUpdate(doc)).toString("hex");
  stack!.script("compose.sh", "exec", "-T", "postgres", "psql", "-U", "eventstorming", "-c", `insert into canvas_documents (canvas_id, state) values ('ops-board', decode('${state}', 'hex'))`);
  stack!.script("add-user.sh", "carol", "carol@example.test", "Carol", "Test");
  expect(counts()).toEqual(["1", "1"]);
  const first = git("rev-parse", "HEAD");

  // REQ-001 AC-1: a newer commit passes every check.
  git("commit", "--quiet", "--allow-empty", "-m", "a good release");
  const good = git("rev-parse", "HEAD");
  git("reset", "--quiet", "--hard", first);
  const updated = run("update.sh", good);
  expect(updated.status).toBe(0);
  expect(updated.stdout).toContain(`Updated from ${first.slice(0, 7)} to ${good.slice(0, 7)}.`);
  expect(git("rev-parse", "HEAD")).toBe(good);

  // REQ-001 AC-2: a release whose sync server never turns healthy goes back to the good one, with its data.
  const extra = path.join(clone, "deploy/rehearsal/compose.rehearsal.yml");
  writeFileSync(extra, readFileSync(extra, "utf8").replace("  sync-server:\n    mem_limit: 256m\n", '  sync-server:\n    mem_limit: 256m\n    healthcheck:\n      test: ["CMD", "false"]\n      interval: 2s\n      retries: 1\n'));
  git("commit", "--quiet", "--all", "-m", "a broken release");
  const broken = git("rev-parse", "HEAD");
  git("reset", "--quiet", "--hard", good);
  const rolled = run("update.sh", broken);
  expect(rolled.status).toBe(6);
  expect(rolled.stderr).toContain(`Rolled back to ${good.slice(0, 7)}, because ${broken.slice(0, 7)} failed its checks. Data restored: no.`);
  expect(git("rev-parse", "HEAD")).toBe(good);
  expect(readFileSync(path.join(stack!.dir, "last-update.txt"), "utf8")).toMatch(/^result=rolled-back\n/);
  expect(counts()).toEqual(["1", "1"]);

  // REQ-002: a new server holds only the settings file and the backups, with no drill record, as Azure holds them.
  const backup = stack!.script("compose.sh", "exec", "-T", "backup", "sh", "/backup.sh", "now").trim();
  stack!.script("compose.sh", "down", "--volumes", "--remove-orphans", ...(cold ? ["--rmi", "all"] : []));
  if (cold) {
    execFileSync("docker", ["builder", "prune", "--all", "--force"], { stdio: "ignore" });
    execFileSync("docker", ["image", "prune", "--all", "--force"], { stdio: "ignore" });
  }
  const data = stack!.env.DATA_DIR!;
  execFileSync("docker", ["run", "--rm", "-v", `${data}:/data`, "postgres:16-alpine", "sh", "-c", "rm -rf /data/turn-tls /data/offsite /data/backups/*-drill.txt"]);

  // REQ-002 AC-1 and AC-2: rebuild.sh brings both databases back within the target.
  const rebuilt = run("rebuild.sh");
  expect(rebuilt.status).toBe(0);
  const seconds = Number(rebuilt.stdout.match(new RegExp(`^Rebuilt from backup ${backup} in (\\d+) seconds, with 1 canvases and \\d+ people\\.$`, "m"))?.[1]);
  console.log(`rebuild.sh took ${seconds} seconds${cold ? " from cold images" : ""}, and the target is ${TARGET_SECONDS}.`);
  expect(seconds).toBeLessThanOrEqual(TARGET_SECONDS);
  expect(counts()).toEqual(["1", "1"]);
});
