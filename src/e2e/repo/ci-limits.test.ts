// 0000209 REQ-002 and REQ-003: every CI job stops at a time limit, and CI keeps the proximity image in its cache.
// 0000210 REQ-002: one job fills the cache, so a run builds the proximity image at most once.
// 0000217: the browsers and their system packages come from the CI cache, and a retry waits for the package lock.
// 0000218: a job installs the app and the proximity service at the pin together, as both guides say (ADR-0217).
// 0000226: a job rehearses an update, a rollback, and a rebuild from cold images (ADR-0226, ADR-0227).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const read = (file: string) => readFileSync(path.join(repoRoot, file), "utf8");
const ci = read(".github/workflows/ci.yml");

/** Each job of the workflow by its id, as the text from its key to the next job. */
function jobs(workflow: string): Map<string, string> {
  const body = workflow.slice(workflow.indexOf("\njobs:\n"));
  const parts = body.split(/\n(?= {2}[a-z0-9-]+:\n)/).slice(1);
  return new Map(parts.map((part) => [part.match(/^ {2}([a-z0-9-]+):/)?.[1] ?? "", part]));
}

/** Each step of a job as its text, from its dash to the next one. */
const steps = (job: string) => job.split(/\n(?= {6}- )/).slice(1);

describe("0000209 REQ-002 CI time limits", () => {
  const byId = jobs(ci);

  it("AC-1: each job stops at about twice its usual time", () => {
    const limits = Object.fromEntries([...byId].map(([id, job]) => [id, Number(job.match(/\n {4}timeout-minutes: (\d+)\n/)?.[1])]));
    expect(limits).toEqual({
      changes: 5,
      "proximity-image": 15,
      "proximity-newest": 5,
      secrets: 5,
      checks: 15,
      e2e: 15,
      "e2e-summary": 5,
      perf: 15,
      terraform: 5,
      rehearsal: 15,
      ops: 40,
      joint: 15,
      compose: 10,
    });
  });

  it("AC-2: each browser install goes through the cached action and stops after 8 minutes", () => {
    const installs = [...byId.values()].flatMap(steps).filter((step) => step.includes("playwright-browsers"));
    expect(installs).toHaveLength(4);
    for (const step of installs) {
      expect(step).toContain("timeout-minutes: 8\n");
      expect(step).toContain("uses: ./.github/actions/playwright-browsers\n");
      expect(step).not.toContain("playwright install");
    }
  });
});

describe("0000226 the update and rebuild rehearsal", () => {
  it("REQ-002 AC-2: runs the rehearsal from cold images on each pull request that touches the app", () => {
    const job = jobs(ci).get("ops") ?? "";
    expect(job).toContain("name: Update and rebuild rehearsal\n");
    expect(job).toContain("if: needs.changes.outputs.app == 'true'\n");
    expect(job).toMatch(/- run: pnpm rehearse:ops\n {8}env:\n {10}REHEARSAL_COLD: "1"\n/);
    expect(JSON.parse(read("package.json")).scripts["rehearse:ops"]).toBe("pnpm --filter @event-storming/e2e run rehearse:ops");
    expect(JSON.parse(read("src/e2e/package.json")).scripts["rehearse:ops"]).toBe("playwright test -c rehearsal/rehearsal.config.ts ops.rehearsal.ts");
  });
});

describe("0000209 REQ-003 the proximity image cache", () => {
  const action = read(".github/actions/proximity-image/action.yml");
  const byId = jobs(ci);

  it("AC-1: the key is the commit that docker-compose.yml pins", () => {
    const pin = read("docker-compose.yml").match(/proximity-voice-service\.git#([0-9a-f]{40})/)?.[1];
    expect(pin).toBeTruthy();
    expect(action).toContain("grep -o 'proximity-voice-service\\.git#[0-9a-f]\\{40\\}' docker-compose.yml");
    expect(action).toContain('echo "key=proximity-server-$commit"');
    expect(action.match(/key: \$\{\{ steps\.pin\.outputs\.key \}\}/g)).toHaveLength(2);
  });

  it("AC-2 and AC-3: a hit loads the image and skips the build, and a miss builds, retries, and saves", () => {
    const parts = steps(action.replace(/\n {4}- /g, "\n      - "));
    const step = (name: string) => parts.find((part) => part.includes(`name: ${name}\n`)) ?? "";
    expect(step("Load the proximity image from the cache")).toContain("if: steps.cache.outputs.cache-hit == 'true'");
    expect(step("Load the proximity image from the cache")).toContain('docker load --input "$RUNNER_TEMP/proximity-server.tar"');
    const build = step("Build the proximity service from its commit");
    expect(build).toContain("if: steps.cache.outputs.cache-hit != 'true'");
    expect(build).toContain("for wait in 30 60 120 0; do docker compose build proximity-server && break;");
    expect(build).toContain('then docker save --output "$RUNNER_TEMP/proximity-server.tar" "$IMAGE"; fi');
    expect(step("Save the proximity image to the cache")).toContain("if: steps.cache.outputs.cache-hit != 'true' && env.PROXIMITY_CONTEXT == ''");
  });

  it("AC-1: PROXIMITY_CONTEXT builds another checkout of the service and skips the cache, which keys the pinned commit only", () => {
    const compose = read("docker-compose.yml");
    expect(compose).toMatch(/context: \$\{PROXIMITY_CONTEXT:-https:\/\/github\.com\/martinmayer-tech\/proximity-voice-service\.git#[0-9a-f]{40}\}\n/);
    const parts = steps(action.replace(/\n {4}- /g, "\n      - "));
    const step = (name: string) => parts.find((part) => part.includes(`name: ${name}\n`)) ?? "";
    expect(step("Restore the proximity image from the cache")).toContain("if: env.PROXIMITY_CONTEXT == ''");
    expect(step("Build the proximity service from its commit")).toContain('other=${PROXIMITY_CONTEXT:-}');
    expect(step("Build the proximity service from its commit")).toContain('if [ -z "$other" ]; then docker save');
  });

  it("AC-2: the jobs that start the proximity service use the cache, and build nothing else of it", () => {
    for (const id of ["proximity-image", "e2e", "compose", "joint"]) {
      const job = byId.get(id) ?? "";
      expect(job, id).toContain("uses: ./.github/actions/proximity-image");
      expect(job.indexOf("uses: ./.github/actions/proximity-image"), id).toBeGreaterThan(job.indexOf("uses: actions/checkout"));
      expect(job, id).not.toMatch(/docker compose build(?! \$\(docker compose config --services \| grep -vx proximity-server\))/);
    }
    for (const [id, job] of byId) if (!["proximity-image", "e2e", "compose", "joint"].includes(id)) expect(job, id).not.toContain("proximity-server");
  });
});

describe("0000210 REQ-002 the proximity image builds once per run", () => {
  const action = read(".github/actions/proximity-image/action.yml");
  const byId = jobs(ci);
  const warm = byId.get("proximity-image") ?? "";
  const parts = steps(action.replace(/\n {4}- /g, "\n      - "));
  const step = (name: string) => parts.find((part) => part.includes(`name: ${name}\n`)) ?? "";

  it("AC-1: one job looks the image up, and builds and saves it on a miss", () => {
    expect(warm).toMatch(/uses: \.\/\.github\/actions\/proximity-image\n {8}with:\n {10}load: "false"\n/);
    // It waits for nothing, so it runs beside the job that reads the changed files.
    expect(warm).not.toContain("needs:");
    expect(step("Build the proximity service from its commit")).toContain("for wait in 30 60 120 0; do");
  });

  it("AC-2: each job that starts the proximity service waits for it", () => {
    for (const id of ["e2e", "compose"]) expect(byId.get(id), id).toContain("\n    needs: [changes, proximity-image]\n");
    expect(byId.get("joint")).toContain("\n    needs: [changes, proximity-image, proximity-newest]\n");
    for (const [id, job] of byId) if (!["proximity-image", "e2e", "compose", "joint"].includes(id)) expect(job, id).not.toContain("uses: ./.github/actions/proximity-image");
  });

  it("AC-3: on a hit, the lookup downloads and loads nothing", () => {
    expect(action).toMatch(/\n {2}load:\n[^]*?default: "true"\n/);
    expect(step("Restore the proximity image from the cache")).toContain("lookup-only: ${{ inputs.load != 'true' }}");
    expect(step("Load the proximity image from the cache")).toContain("if: steps.cache.outputs.cache-hit == 'true' && inputs.load == 'true'");
  });
});

describe("0000217 the browser install", () => {
  const action = read(".github/actions/playwright-browsers/action.yml");
  const parts = steps(action.replace(/\n {4}- /g, "\n      - "));
  const step = (name: string) => parts.find((part) => part.includes(`name: ${name}\n`)) ?? "";

  it("keys the cache on the Playwright version, the runner image, and the browsers", () => {
    expect(step("Name the cache from the Playwright version, the runner image, and the browsers")).toContain(
      'echo "key=playwright-$ImageOS-$version-${BROWSERS// /-}"',
    );
    expect(action.match(/key: \$\{\{ steps\.key\.outputs\.key \}\}/g)).toHaveLength(2);
    expect(action.match(/~\/\.cache\/ms-playwright\n {10}\$\{\{ runner\.temp \}\}\/playwright-debs\n/g)).toHaveLength(2);
    expect(step("Save the browsers and their packages to the cache")).toContain("if: steps.cache.outputs.cache-hit != 'true'");
  });

  it("lets apt retry a stalled download, and makes a second try wait for the package lock", () => {
    const deps = step("Install the system packages, with one retry");
    for (const setting of ['Acquire::Retries "5";', 'Acquire::http::Timeout "30";', 'DPkg::Lock::Timeout "120";', 'Keep-Downloaded-Packages "true";']) {
      expect(deps).toContain(setting);
    }
    expect(deps).toContain("timeout --kill-after=15 140 pnpm --filter @event-storming/e2e exec playwright install-deps $BROWSERS && break;");
    expect(deps).toContain('sudo cp "$RUNNER_TEMP"/playwright-debs/*.deb /var/cache/apt/archives/');
  });

  it("keeps every try inside the step's 8 minutes", () => {
    // Two tries of the packages and two of the browsers, each with its grace period, fit in 480 seconds.
    const tries = [...action.matchAll(/timeout --kill-after=(\d+) (\d+) /g)].map((match) => Number(match[1]) + Number(match[2]));
    expect(tries).toHaveLength(2);
    expect(2 * tries.reduce((sum, seconds) => sum + seconds, 0)).toBeLessThanOrEqual(8 * 60);
  });
});

describe("0000218 the joint install", () => {
  const job = jobs(ci).get("joint") ?? "";
  const script = read("deploy/rehearsal/joint-install.sh");
  const guide = read("deploy/server/README.md");

  it("loads the proximity image from the cache before it installs both projects", () => {
    expect(job).toContain("if: needs.changes.outputs.app == 'true'\n");
    expect(job.indexOf("uses: ./.github/actions/proximity-image")).toBeLessThan(job.indexOf("run: pnpm rehearse:joint"));
    expect(read("src/e2e/package.json")).toContain('"rehearse:joint": "playwright test -c rehearsal/rehearsal.config.ts joint.rehearsal.ts"');
  });

  it("runs each step of the app guide, and the steps of the proximity guide that the app guide names", () => {
    for (const step of [2, 3, 4, 5, 6, 7, 8]) expect(script).toMatch(new RegExp(`step "Step ${step}: `));
    // "Then do steps 3 to 8 and 10 to 12": step 12 copies files to a password manager, which a script can't.
    expect(guide).toContain('Then do steps 3 to 8 and 10 to 12 of "Install" in `/srv/proximity/deploy/shared-server/README.md`');
    for (const step of ["3", "4", "5", "6 and 7", "8", "10", "11"]) expect(script).toContain(`step "Proximity step${step.includes(" ") ? "s" : ""} ${step}: `);
    expect(script).not.toMatch(/Proximity step 9\b/);
  });
});

describe("0000220 the joint install runs at both ends of the proximity range", () => {
  const byId = jobs(ci);
  const joint = byId.get("joint") ?? "";
  const newest = byId.get("proximity-newest") ?? "";
  const action = read(".github/actions/proximity-image/action.yml");

  it("resolves the newest release of the major version, and never fails on a newer major", () => {
    expect(newest).toContain("run: node deploy/proximity/release.mjs newest --github-output || true");
    expect(newest).not.toContain("needs:");
  });

  it("installs the oldest service, the pin, and the newest, each from an image cached by its commit", () => {
    expect(joint).toMatch(/matrix:\n {8}service: \[oldest, newest\]\n/);
    expect(joint).toContain("fail-fast: false");
    expect(joint).toContain("PROXIMITY_COMMIT: ${{ matrix.service == 'newest' && needs.proximity-newest.outputs.sha || '' }}");
    expect(joint).toMatch(/uses: \.\/\.github\/actions\/proximity-image\n {8}with:\n {10}commit: \$\{\{ env\.PROXIMITY_COMMIT \}\}\n/);
    expect(action).toContain('echo "key=proximity-server-$commit"');
    expect(action).toContain("commit=$COMMIT");
  });

  it("fails the newest end with a plain reason on a newer major release or on none", () => {
    expect(joint).toContain("if: matrix.service == 'newest'");
    expect(joint).toContain("::error title=Newer proximity contract::");
    expect(joint).toContain("::error title=No proximity release::");
  });
});

describe("0000220 the proximity SDK bump", () => {
  const bump = read(".github/workflows/proximity-sdk-bump.yml");
  const byId = jobs(bump);

  it("runs daily and by hand, with a time limit, and starts CI by dispatch since GITHUB_TOKEN pushes start none", () => {
    expect(bump).toMatch(/\n {2}schedule:\n {4}- cron: "[^"]+"\n {2}workflow_dispatch:\n/);
    expect(bump).not.toContain("repository_dispatch");
    expect(Number(byId.get("bump")?.match(/\n {4}timeout-minutes: (\d+)\n/)?.[1])).toBe(60);
    expect(ci).toMatch(/\n {2}workflow_dispatch:\n/);
    expect(bump).toContain('gh workflow run ci.yml --ref "$BRANCH"');
    expect(bump).toContain("gh workflow run ci.yml --ref main");
  });

  it("merges only after the dispatched CI run passes, on a feat/ branch, and opens an issue for a newer major", () => {
    const merge = bump.indexOf('gh pr merge "$BRANCH" --squash');
    expect(bump.indexOf('gh run watch "$run" --exit-status')).toBeGreaterThan(0);
    expect(merge).toBeGreaterThan(bump.indexOf('gh run watch "$run" --exit-status'));
    expect(bump).toContain('branch="feat/proximity-sdk-$VERSION"');
    expect(bump).toContain("if: steps.newest.outputs.newer != ''");
    expect(bump).toContain("gh issue create");
  });

  it("adds no secret, and raises the pin only when the SDK needs a newer contract minor", () => {
    expect(bump).not.toMatch(/secrets\./);
    expect(bump).toContain('pin=$(node deploy/proximity/release.mjs of "$sdk" | jq -r .sha)');
  });
});
