// 0000123 REQ-001: the end-to-end suite runs in Chromium, Firefox, and WebKit (ADR-0137).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import config from "../playwright.config";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");
const FAKE_MEDIA = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];

describe("0000123 req-001 three browser engines", () => {
  const projects = config.projects ?? [];
  const byName = new Map(projects.map((project) => [project.name, project]));

  it("AC-1: the config holds the chromium, firefox, and webkit projects", () => {
    expect(projects.map((project) => project.name)).toEqual(["chromium", "firefox", "webkit"]);
    expect(byName.get("firefox")?.use?.defaultBrowserType).toBe("firefox");
    expect(byName.get("webkit")?.use?.defaultBrowserType).toBe("webkit");
  });

  it("AC-1: only the chromium project sets the fake media flags", () => {
    expect(byName.get("chromium")?.use?.launchOptions?.args).toEqual(FAKE_MEDIA);
    expect(byName.get("firefox")?.use?.launchOptions).toBeUndefined();
    expect(byName.get("webkit")?.use?.launchOptions).toBeUndefined();
    for (const spec of ["voice.spec.ts", "tutorial.spec.ts"]) {
      expect(read(`src/e2e/tests/${spec}`), spec).not.toContain("--use-fake-device-for-media-stream");
    }
  });

  it("AC-1: the end-to-end job runs one CI job per browser and two for WebKit, and other jobs install all three (ADR-0192, ADR-0193)", () => {
    const ci = read(".github/workflows/ci.yml");
    const e2e = ci.slice(ci.indexOf("\n  e2e:\n"), ci.indexOf("\n  e2e-summary:\n"));
    for (const entry of [
      "- browser: chromium\n            shard: 1/1",
      "- browser: firefox\n            shard: 1/1",
      "- browser: webkit\n            shard: 1/2",
      "- browser: webkit\n            shard: 2/2",
    ]) {
      expect(e2e).toContain(entry);
    }
    expect(e2e).toContain("uses: ./.github/actions/playwright-browsers\n        with:\n          browsers: ${{ matrix.browser }}\n");
    // WebKit runs as two shards, so it takes about as long as the other browsers (ADR-0193).
    expect(e2e).toContain("playwright test --project=${{ matrix.browser }} --shard=${{ matrix.shard }}");
    expect(e2e).toContain("name: playwright-report-${{ matrix.browser }}-${{ strategy.job-index }}");
    const rest = ci.replace(e2e, "");
    // Each install goes through the cached action (0000217).
    // The joint install drives Chromium only, because its checks need one engine (0000218, ADR-0217).
    const joint = ci.slice(ci.indexOf("\n  joint:\n"), ci.indexOf("\n  compose:\n"));
    expect(joint).toContain("uses: ./.github/actions/playwright-browsers\n        with:\n          browsers: chromium\n");
    const installs = rest.replace(joint, "").match(/uses: \.\/\.github\/actions\/playwright-browsers\n {8}with:\n {10}browsers: [^\n]*/g) ?? [];
    expect(installs.length).toBeGreaterThan(0);
    for (const line of installs) expect(line).toMatch(/browsers: chromium firefox webkit$/);
  });

  it("AC-1: a summary check keeps the End-to-end tests name and fails when a browser fails (ADR-0192)", () => {
    const ci = read(".github/workflows/ci.yml");
    const summary = ci.slice(ci.indexOf("\n  e2e-summary:\n"), ci.indexOf("\n  perf:\n"));
    expect(summary).toContain("name: End-to-end tests\n");
    expect(summary).toContain("if: always()");
    expect(summary).toMatch(/RESULT" != "success" \]; then exit 1/);
  });

  it("a records-only pull request skips the app jobs, and a push to main runs them (ADR-0192)", () => {
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toContain('if [ "$EVENT" != "pull_request" ]; then echo "app=true"');
    expect(ci).toContain("grep -qvE '^(plan/|docs/)|\\.md$'");
    // The e2e, compose, and joint jobs also wait for the proximity image cache (0000210, 0000218). The joint job also
    // waits for the newest proximity release (0000220). 0000226 adds the update and rebuild rehearsal.
    const gated = ci.match(/needs: (?:changes|\[changes, proximity-image(?:, proximity-newest)?\])\n {4}if: needs\.changes\.outputs\.app == 'true'/g) ?? [];
    expect(gated.length).toBe(8);
  });
});
