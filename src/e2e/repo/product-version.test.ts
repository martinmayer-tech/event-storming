// 0000176 REQ-007: product.yml and docs/about.md hold the version that product-version.mjs derives (ADR-0193).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");

describe("0000176 req-007 one product version", () => {
  const derived = execFileSync("node", ["ravintio-north-star/scripts/product-version.mjs"], { cwd: repoRoot, encoding: "utf8" }).trim();

  it("AC-2: product.yml holds the derived version", () => {
    expect(derived).toMatch(/^\d+\.\d+\.\d+$/);
    expect(/^version: "([^"]+)"$/m.exec(read("product.yml"))?.[1]).toBe(derived);
  });

  it("AC-2: docs/about.md holds the derived version", () => {
    expect(/^\| Version \| `([^`]+)` \|$/m.exec(read("docs/about.md"))?.[1]).toBe(derived);
  });
});
