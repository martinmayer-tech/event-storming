// 0000223: the hooks in .githooks keep a secret on this computer (ADR-0224). They run in throwaway repositories here,
// with a fake gitleaks that fails on the word LEAK, as the real one fails on a secret.
// 0000225: each hook then runs the pack hook of the same name (ADR-0225). Fake pack hooks log what they get.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");
const TOOLS = ["bash", "cat", "dirname", "env", "git", "grep"];

/** Fails on the word LEAK in what Git shows for the arguments, as gitleaks does on a secret. */
const FAKE_GITLEAKS = `#!/usr/bin/env bash
echo "$*" >> "$CALLS"
for arg in "$@"; do
  case $arg in
    --staged) found=$(git diff --staged) ;;
    --log-opts=*) found=$(git log -p \${arg#--log-opts=}) ;;
  esac
done
if grep -q LEAK <<< "$found"; then exit 1; fi
`;

/** Logs its name, its arguments, and for pre-push its standard input, then exits with PACK_EXIT. */
const FAKE_PACK_HOOK = `#!/usr/bin/env bash
echo "\${0##*/} $*" >> "$PACK_LOG"
if [ "\${0##*/}" = pre-push ]; then cat >> "$PACK_LOG"; fi
exit "\${PACK_EXIT:-0}"
`;
const PACK_HOOKS = ["pre-commit", "pre-push", "commit-msg"];

let folder = "";
let work = "";
let env: NodeJS.ProcessEnv = {};

const git = (...args: string[]) => spawnSync("git", args, { cwd: work, encoding: "utf8", env });
function commit(text: string, ...flags: string[]) {
  writeFileSync(path.join(work, "file.txt"), text);
  git("add", "file.txt");
  return git("commit", "--quiet", "--message", "Change the file", ...flags);
}
const packLog = () => (existsSync(env.PACK_LOG!) ? readFileSync(env.PACK_LOG!, "utf8") : "");
const sha = (ref: string) => git("rev-parse", ref).stdout.trim();
const ZERO = "0".repeat(40);
const remoteBranches = () => execFileSync("git", ["branch", "--format=%(refname:short)"], { cwd: path.join(folder, "remote.git"), encoding: "utf8" }).trim();

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "secret-hooks-"));
  work = path.join(folder, "work");
  const bin = path.join(folder, "bin");
  mkdirSync(bin);
  // Only these programs exist, so a real gitleaks or Docker on this computer takes no part.
  for (const name of TOOLS) symlinkSync(execFileSync("which", [name], { encoding: "utf8" }).trim(), path.join(bin, name));
  writeFileSync(path.join(bin, "gitleaks"), FAKE_GITLEAKS);
  chmodSync(path.join(bin, "gitleaks"), 0o755);
  env = { PATH: bin, HOME: folder, CALLS: path.join(folder, "calls"), PACK_LOG: path.join(folder, "pack"), GIT_CONFIG_NOSYSTEM: "1" };
  execFileSync("git", ["init", "--quiet", "--bare", path.join(folder, "remote.git")]);
  execFileSync("git", ["init", "--quiet", "--initial-branch=main", work]);
  cpSync(path.join(repoRoot, ".githooks"), path.join(work, ".githooks"), { recursive: true });
  const packHooks = path.join(work, "ravintio-north-star", "hooks");
  mkdirSync(packHooks, { recursive: true });
  for (const name of PACK_HOOKS) {
    writeFileSync(path.join(packHooks, name), FAKE_PACK_HOOK);
    chmodSync(path.join(packHooks, name), 0o755);
  }
  for (const [key, value] of [["user.name", "Ada"], ["user.email", "ada@example.test"], ["core.hooksPath", ".githooks"]] as const) git("config", key, value);
  git("remote", "add", "origin", path.join(folder, "remote.git"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

describe("0000223 a secret never leaves this computer", () => {
  it("refuses a commit that adds a secret, and takes one that doesn't", () => {
    expect(commit("LEAK")).toMatchObject({ status: 1, stderr: expect.stringContaining("Commit refused") as string });
    expect(commit("fine").status).toBe(0);
    expect(readFileSync(env.CALLS!, "utf8")).toContain(`--config ${git("rev-parse", "--show-toplevel").stdout.trim()}/.github/gitleaks.toml --redact`);
  });

  it("refuses a push with a secret in an earlier commit, though the last one removes it", () => {
    commit("fine");
    expect(git("push", "origin", "main").status).toBe(0);
    commit("LEAK", "--no-verify");
    commit("fine again");
    git("branch", "topic");
    expect(git("push", "origin", "main", "topic")).toMatchObject({ stderr: expect.stringContaining("Push refused") as string });
    expect(remoteBranches()).toBe("main");
  });

  it("scans the whole history for a new remote, and nothing for a deleted branch", () => {
    commit("fine");
    git("push", "origin", "main", "main:old");
    rmSync(env.CALLS!);
    expect(git("push", "origin", ":old").status).toBe(0);
    expect(existsSync(env.CALLS!)).toBe(false);
    commit("LEAK", "--no-verify");
    git("update-ref", "refs/remotes/origin/main", "main");
    execFileSync("git", ["init", "--quiet", "--bare", path.join(folder, "second.git")]);
    expect(git("push", path.join(folder, "second.git"), "main").stderr).toContain("Push refused");
  });

  it("refuses both when neither gitleaks nor Docker can scan, and names the install", () => {
    commit("fine");
    rmSync(path.join(env.PATH!, "gitleaks"));
    expect(commit("more")).toMatchObject({ status: 1, stderr: expect.stringContaining("brew install gitleaks") as string });
    expect(git("push", "origin", "main").stderr).toContain("Push refused");
    expect(remoteBranches()).toBe("");
  });

  it("turns on with pnpm install, and scans with the image of CI", () => {
    expect((JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts.prepare).toBe("bash .githooks/install.sh || true");
    for (const name of ["pre-commit", "pre-push", "commit-msg", "run-pack-hook.sh", "install.sh", "secret-scan.sh"]) {
      expect(statSync(path.join(repoRoot, ".githooks", name)).mode & 0o111, name).toBe(0o111);
    }
    const image = /ghcr\.io\/gitleaks\/gitleaks:v[\d.]+@sha256:[0-9a-f]{64}/;
    expect(image.exec(read(".githooks/secret-scan.sh"))?.[0]).toBe(image.exec(read(".github/workflows/ci.yml"))?.[0]);
  });

  it("allows exact values only, with no file, folder, or commit rules", () => {
    const config = read(".github/gitleaks.toml");
    expect(config).toContain("useDefault = true");
    expect(config).not.toMatch(/^\s*(paths|commits|files|stopwords)\s*=/m);
  });
});

describe("0000225 the pack hooks run after the secret scan", () => {
  it("runs all three pack hooks with the arguments of Git", () => {
    expect(commit("fine").status).toBe(0);
    expect(packLog()).toBe("pre-commit \ncommit-msg .git/COMMIT_EDITMSG\n");
    expect(git("push", "origin", "main").status).toBe(0);
    expect(packLog()).toContain(`pre-push origin ${path.join(folder, "remote.git")}\nrefs/heads/main ${sha("main")} refs/heads/main ${ZERO}\n`);
  });

  it("stops a commit with a secret before the pack hooks run", () => {
    expect(commit("LEAK")).toMatchObject({ status: 1, stderr: expect.stringContaining("Commit refused") as string });
    expect(packLog()).toBe("");
  });

  it("gives the pushed refs to the scan and then to the pack hook", () => {
    commit("fine");
    git("branch", "topic");
    commit("fine again");
    rmSync(env.PACK_LOG!);
    expect(git("push", "origin", "main", "topic").status).toBe(0);
    const calls = readFileSync(env.CALLS!, "utf8");
    for (const ref of ["main", "topic"]) expect(calls).toContain(`--log-opts=--diff-merges=first-parent ${sha(ref)} --not --remotes=origin`);
    const lines = packLog().trim().split("\n");
    expect(lines[0]).toBe(`pre-push origin ${path.join(folder, "remote.git")}`);
    expect(lines.slice(1).sort()).toEqual([`refs/heads/main ${sha("main")} refs/heads/main ${ZERO}`, `refs/heads/topic ${sha("topic")} refs/heads/topic ${ZERO}`]);

    commit("LEAK", "--no-verify");
    rmSync(env.PACK_LOG!);
    expect(git("push", "origin", "main").stderr).toContain("Push refused");
    expect(packLog()).toBe("");
  });

  it("refuses when a pack hook fails, and passes when a pack hook is missing or not executable", () => {
    env.PACK_EXIT = "1";
    expect(commit("fine").status).toBe(1);
    expect(packLog()).toBe("pre-commit \n");
    const packHooks = path.join(work, "ravintio-north-star", "hooks");
    chmodSync(path.join(packHooks, "pre-commit"), 0o644);
    rmSync(path.join(packHooks, "commit-msg"));
    rmSync(path.join(packHooks, "pre-push"));
    expect(commit("fine").status).toBe(0);
    expect(git("push", "origin", "main").status).toBe(0);
    rmSync(path.join(work, "ravintio-north-star"), { recursive: true });
    expect(commit("fine again").status).toBe(0);
  });

  it("keeps .githooks when the pack setup sets core.hooksPath again, or uninstall unsets it", () => {
    git("config", "--unset", "core.hooksPath");
    expect(spawnSync("bash", [".githooks/install.sh"], { cwd: work, encoding: "utf8", env }).status).toBe(0);
    // What ravintio-north-star/setup.sh runs, in activate_guardrails.
    git("config", "core.hooksPath", "ravintio-north-star/hooks");
    expect(git("rev-parse", "--git-path", "hooks").stdout.trim()).toBe(".githooks");
    expect(commit("LEAK")).toMatchObject({ status: 1, stderr: expect.stringContaining("Commit refused") as string });
    expect(commit("fine").status).toBe(0);
    expect(packLog()).toContain("pre-commit \ncommit-msg .git/COMMIT_EDITMSG\n");
    // What setup.sh --uninstall runs.
    git("config", "--unset", "core.hooksPath");
    expect(git("rev-parse", "--git-path", "hooks").stdout.trim()).toBe(".githooks");
  });
});
