// 0000146 REQ-001: Claude Code adds no attribution line in this repository (ADR-0163).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

/** True when an ignore rule covers the path. Git exits with 0 for an ignored path and 1 for any other. */
function ignored(file: string): boolean {
  const { status } = spawnSync("git", ["check-ignore", "--quiet", "--no-index", file], { cwd: repoRoot });
  expect([0, 1]).toContain(status);
  return status === 0;
}

describe("0000146 req-001 agent attribution settings", () => {
  it("AC-1: the project settings turn off every attribution line", () => {
    const settings = JSON.parse(readFileSync(path.join(repoRoot, ".claude/settings.json"), "utf8"));
    expect(settings.attribution).toEqual({ commit: "", pr: "", sessionUrl: false });
  });

  it("AC-2: Git tracks the shared settings and ignores the rest of the folder", () => {
    expect(ignored(".claude/settings.json")).toBe(false);
    for (const file of [".claude/settings.local.json", ".claude/skills/a/SKILL.md", "CLAUDE.md"]) expect(ignored(file), file).toBe(true);
  });
});
