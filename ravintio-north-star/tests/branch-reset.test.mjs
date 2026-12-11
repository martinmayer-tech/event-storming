// req-001-branch-reset-script and req-002-step5-call: the post-squash branch
// reset runs from one script, tested against a local bare remote (feature 0000021).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PACK, runScript, tempDir } from "./helpers.mjs";

// An empty global config keeps commit signing and host settings out of the test.
const ENV = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "test",
  GIT_AUTHOR_EMAIL: "test@example.invalid",
  GIT_COMMITTER_NAME: "test",
  GIT_COMMITTER_EMAIL: "test@example.invalid",
};
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, ...ENV } }).trim();

// Builds a bare remote with main at a new commit and the session branch at an old one.
function setup(t, { keepBranch }) {
  const dir = tempDir(t);
  const remote = join(dir, "remote.git");
  const work = join(dir, "work");
  git(dir, "init", "-q", "--bare", "-b", "main", remote);
  git(dir, "clone", "-q", remote, work);
  writeFileSync(join(work, "a.txt"), "one\n");
  git(work, "add", "a.txt");
  git(work, "commit", "-q", "-m", "first");
  git(work, "push", "-q", "origin", "HEAD:main");
  git(work, "checkout", "-q", "-b", "sess");
  writeFileSync(join(work, "b.txt"), "old\n");
  git(work, "add", "b.txt");
  git(work, "commit", "-q", "-m", "old session work");
  git(work, "push", "-q", "-u", "origin", "sess");
  // The squash lands on main as a new commit.
  git(work, "checkout", "-q", "main");
  writeFileSync(join(work, "c.txt"), "squash\n");
  git(work, "add", "c.txt");
  git(work, "commit", "-q", "-m", "squash");
  git(work, "push", "-q", "origin", "main");
  const main = git(work, "rev-parse", "HEAD");
  git(work, "checkout", "-q", "sess");
  if (!keepBranch) git(work, "push", "-q", "origin", "--delete", "sess");
  return { remote, work, main };
}

const run = (work) => runScript("scripts/branch-reset.mjs", ["sess"], { cwd: work, env: ENV });

test("req-001-branch-reset-script: an existing remote branch gets the lease push", (t) => {
  const { remote, work, main } = setup(t, { keepBranch: true });
  const r = run(work);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /branch-reset: lease/);
  assert.equal(git(remote, "rev-parse", "refs/heads/sess"), main);
  assert.equal(git(work, "rev-parse", "HEAD"), main);
});

test("req-001-branch-reset-script: a deleted remote branch gets a push with -u", (t) => {
  const { remote, work, main } = setup(t, { keepBranch: false });
  const r = run(work);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /branch-reset: upstream/);
  assert.equal(git(remote, "rev-parse", "refs/heads/sess"), main);
  assert.equal(git(work, "rev-parse", "--abbrev-ref", "sess@{upstream}"), "origin/sess");
});

// A pre-push hook acts once during the first push, after the script's ls-remote check.
function raceHook(work, remote, action) {
  const marker = join(work, ".git", "raced");
  const hook = join(work, ".git", "hooks", "pre-push");
  writeFileSync(
    hook,
    `#!/bin/sh\nif [ ! -f "${marker}" ]; then\n  touch "${marker}"\n  ${action(remote)}\nfi\nexit 0\n`,
  );
  chmodSync(hook, 0o755);
}

test("0000021 AC-1: a branch deleted after the check gets a push with -u", (t) => {
  const { remote, work, main } = setup(t, { keepBranch: true });
  raceHook(work, remote, (r) => `git --git-dir="${r}" update-ref -d refs/heads/sess`);
  const r = run(work);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /branch-reset: upstream/);
  assert.equal(git(remote, "rev-parse", "refs/heads/sess"), main);
  assert.equal(git(work, "rev-parse", "--abbrev-ref", "sess@{upstream}"), "origin/sess");
});

test("0000021 AC-2: a branch that moved after the check exits 2 and keeps its new commit", (t) => {
  const { remote, work } = setup(t, { keepBranch: true });
  const moved = git(remote, "rev-parse", "refs/heads/main~1");
  raceHook(work, remote, (r) => `git --git-dir="${r}" update-ref refs/heads/sess ${moved}`);
  const r = run(work);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /branch-reset: git push failed/);
  assert.equal(git(remote, "rev-parse", "refs/heads/sess"), moved);
});

test("req-001-branch-reset-script: a dirty tree exits 2 and pushes nothing", (t) => {
  const { remote, work } = setup(t, { keepBranch: true });
  const before = git(remote, "rev-parse", "refs/heads/sess");
  writeFileSync(join(work, "b.txt"), "uncommitted\n");
  const r = run(work);
  assert.equal(r.status, 2);
  assert.equal(git(remote, "rev-parse", "refs/heads/sess"), before);
});

test("req-002-step5-call: Step 5 runs the script after the close-run wait", () => {
  const t = readFileSync(join(PACK, "skills/ravintio-north-star/SKILL.md"), "utf8");
  const step5 = t.slice(t.indexOf("### Step 5"), t.indexOf("### Step 6"));
  const wait = step5.indexOf("close run");
  const call = step5.indexOf("scripts/branch-reset.mjs");
  assert.ok(wait > 0 && call > wait, "the script runs after the close-run wait");
});
