// 0000138 REQ-001: the page image runs a supported nginx release (ADR-0154).
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

it("AC-1: the page image pins one nginx release of the stable branch", () => {
  const dockerfile = readFileSync(path.join(import.meta.dirname, "../Dockerfile"), "utf8");
  // nginx numbers its stable branches with an even minor version.
  expect(/^FROM nginx:1\.(\d+)\.\d+-alpine$/m.exec(dockerfile)?.[0]).toBe("FROM nginx:1.30.9-alpine");
});
