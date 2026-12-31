// 0000220: deploy/server/check-proximity.sh accepts a live proximity service whose contract fits the vendored SDK:
// the same major version, and the same or a higher minor (ADR-0220). It runs here in a scratch repository, with a
// fake compose.sh that answers for the sync server.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const scratch = mkdtempSync(path.join(tmpdir(), "check-proximity-"));
const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.test", ...args], { cwd: scratch });

/** A repository with the script, an SDK that needs contract 1.1.0, and a fake compose.sh. */
function setUp(): void {
  mkdirSync(path.join(scratch, "deploy/server"), { recursive: true });
  mkdirSync(path.join(scratch, "pkg/package"), { recursive: true });
  mkdirSync(path.join(scratch, "vendor"));
  copyFileSync(path.join(repoRoot, "deploy/server/check-proximity.sh"), path.join(scratch, "deploy/server/check-proximity.sh"));
  writeFileSync(path.join(scratch, "deploy/server/compose.sh"), '#!/bin/sh\ncat >/dev/null\necho "$FAKE_ANSWER"\n');
  chmodSync(path.join(scratch, "deploy/server/compose.sh"), 0o755);
  writeFileSync(path.join(scratch, "pkg/package/package.json"), '{\n  "name": "proximity-client",\n  "version": "0.90.0",\n  "proximityContract": "1.1.0"\n}\n');
  execFileSync("tar", ["-czf", path.join(scratch, "vendor/proximity-client-0.90.0.tgz"), "-C", path.join(scratch, "pkg"), "package"]);
  git("init", "-q");
  git("add", "deploy", "vendor");
  git("commit", "-q", "-m", "scratch");
}
setUp();

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function check(answer: string): { status: number | null; output: string } {
  const run = spawnSync("sh", ["deploy/server/check-proximity.sh"], { cwd: scratch, env: { ...process.env, FAKE_ANSWER: answer }, encoding: "utf8" });
  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

describe("0000220 the proximity contract check", () => {
  it.each(["1.1.0", "1.4.2"])("accepts a service of contract %s for an SDK of contract 1.1.0", (contract) => {
    const { status, output } = check(contract);
    expect(status).toBe(0);
    expect(output).toContain(`speaks contract ${contract}, which fits the SDK of HEAD (contract 1.1.0)`);
  });

  it.each([
    ["1.0.0", "needs 1.1.0 or newer. Update the service first."],
    ["2.0.0", "Their major versions differ"],
    ["none", "predates 0.89.0"],
    ["off", "Voice and chat are off"],
    ["error me 401", "could not ask the proximity service: me 401"],
  ])("refuses the answer %s", (answer, text) => {
    const { status, output } = check(answer);
    expect(status).toBe(2);
    expect(output).toContain(text);
  });
});
