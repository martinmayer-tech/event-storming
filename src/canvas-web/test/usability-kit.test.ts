import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TUTORIAL_STEPS } from "../src/tutorial";

// jsdom gives import.meta.url an http scheme, so the path starts from __dirname.
const read = (name: string): string => readFileSync(join(__dirname, "../../../docs/usability", name), "utf8");

describe("facilitator usability kit (ADR-0140)", () => {
  it("the test plan holds each section", () => {
    const plan = read("test-plan.md");
    for (const heading of ["Goals", "Participants", "Setup", "Tasks", "Measures", "Ethics and data"]) {
      expect(plan).toMatch(new RegExp(`^## ${heading}$`, "m"));
    }
  });

  it("the session script names every tutorial step id", () => {
    const script = read("session-script.md");
    const missing = TUTORIAL_STEPS.map((step) => step.id).filter((id) => !script.includes(`\`${id}\``));
    expect(missing).toEqual([]);
  });

  it("the findings template uses participant codes and asks for no name or email", () => {
    const findings = read("findings-template.md");
    expect(findings).toContain("P1");
    expect(findings).not.toMatch(/\|\s*(name|email)\s*\|/i);
  });
});
