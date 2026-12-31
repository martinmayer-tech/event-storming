// 0000224: batched RED and GREEN markers never fail build-log-check, so the human's standing waiver holds after the
// pack update (feedback 0000170). The pack now reports them as a note. A "Human waiver" line changes nothing.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

function check(log: string) {
  const folder = mkdtempSync(path.join(tmpdir(), "batched-"));
  try {
    writeFileSync(path.join(folder, "build-log.md"), log);
    return spawnSync("node", [path.join(repoRoot, "ravintio-north-star/scripts/build-log-check.mjs"), path.join(folder, "build-log.md")], { encoding: "utf8" });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const batched = ["- RED: U1 (2026-12-31T07:00Z)", "- RED: U2 (2026-12-31T07:00Z)", "- RED: U3 (2026-12-31T07:00Z)"].join("\n");

describe("0000224 batched markers", () => {
  it("are a note, never a finding, with or without a waiver line", () => {
    for (const log of [`# Build log\n\n${batched}\n`, `# Build log\n\nHuman waiver: Batched markers, 2026-12-31, standing approval\n\n${batched}\n`]) {
      const { stdout } = check(log);
      expect(stdout).toContain("note: Batched markers: 3 units share the time 2026-12-31T07:00Z");
      expect(stdout.split("\n").filter((line) => /Batched markers/.test(line) && !line.includes("note:"))).toEqual([]);
    }
  });
});
