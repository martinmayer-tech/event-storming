# Build report - 0000175-arrow-voting

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 195 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 31 | 1919 | 0 |
| P3 Validate and Accept | 0 | primary | 10 | 638 | 0 |
| P4 Ship | 0 | primary | 0 | 4 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000175-arrow-voting

**Run speed:** standard

## Agent assessment

- Scope: one run shipped the bundle of four roadmap rows: 0000175 arrow voting, 0000177 facilitator controls, 0000179 walk-through progress, and 0000180 authors and pins.
- Parallelism: the lead built the shared model and the page hooks first, as U1 and U9. Then helpers wrote U3 to U7 in parallel, each in its own new files. Only the lead logged markers and committed.
- Self-corrections: 4.
  - A second badge draw threw in the PixiJS fake, so the fake gained `removeChildren`.
  - The ticks and the pin borrowed other icons, so the icon set gained check, resolve, and pin.
  - axe found the 10 px step dots too small, so each became a 24 px button.
- Plan change: 1. U9 joined the plan to lay the shared page hooks before the helpers started.
- Stops: none.
- Marker gap: U8, the browser spec, logged no RED at the moment its first run failed. A later log line records the failure. U8 carries no GREEN or Done marker.
- Inherited failures: `agents.spec.ts` failed 3 tests here, because it expects port 1234, which another checkout holds. CI runs it on its own stack.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it and started no container. Its own servers ran on ports 1240 and 5180.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here.
- The agent ran no local perf pair. The CI Performance gate measures the change.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 8 | 0 |
