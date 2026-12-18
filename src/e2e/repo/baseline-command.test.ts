// 0000128 REQ-001: the baseline command installs locked packages before the suite (ADR-0143).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

/** The `baselineCommand` value in a `product.yml` text. */
function baselineCommand(manifest: string): string {
  const value = /^baselineCommand:\s*"([^"]*)"\s*$/m.exec(manifest)?.[1];
  if (value === undefined) throw new Error("product.yml has no quoted baselineCommand");
  return value;
}

describe("0000128 REQ-001 clean-clone baseline install (ADR-0143)", () => {
  it("AC-1: baselineCommand installs with the frozen lockfile, then runs the suite", () => {
    const command = baselineCommand(readFileSync(path.join(repoRoot, "product.yml"), "utf8"));
    expect(command.split("&&").map((step) => step.trim())).toEqual([
      "pnpm install --frozen-lockfile",
      "pnpm test",
    ]);
    expect(baselineCommand('baselineCommand: "pnpm test"\n')).toBe("pnpm test");
  });
});
