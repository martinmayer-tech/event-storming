// 0000145 REQ-001: a private route for security reports (ADR-0162).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");

describe("0000145 req-001 security policy", () => {
  it("AC-1: the policy links to the private report form, and the README links to the policy", () => {
    expect(read("SECURITY.md")).toContain("https://github.com/martinmayer-tech/event-storming/security/advisories/new");
    expect(read("README.md")).toContain("(SECURITY.md)");
  });

  it("AC-2: the policy keeps an open weakness out of public files", () => {
    const rule = read("SECURITY.md").split("## For maintainers")[1] ?? "";
    for (const place of ["draft advisory", "backlog", "roadmap", "issues", "pull requests"]) expect(rule).toContain(place);
  });
});
