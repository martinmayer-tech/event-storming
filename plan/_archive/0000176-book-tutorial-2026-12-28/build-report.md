# Build report - 0000176-book-tutorial

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 105 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 32 | 1952 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 231 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000176-book-tutorial

**Run speed:** standard

## Agent assessment

- Scope: one run shipped the bundle of three roadmap rows: 0000176 book tutorial, 0000178 board templates, and 0000181 glossary, rephrase flag, and wrap-up. It also sharded WebKit in CI and fixed the product version.
- Parallelism: the lead built the shared model and the page hooks first, as U1 and U3. Then three helpers built U4 to U6 in parallel, each in its own files. A fourth helper wrote the component records. Only the lead logged markers and committed.
- Each helper wrote its failing tests first and stopped. The lead ran them, logged RED, and then let the helper write the code.
- Self-corrections: 2.
  - The Workshop panel covered the wrapped dock at 768 px, so the side column now reads the dock's height.
  - The tutorial reload case raced its last save, so it now waits for the save.
- Plan change: none.
- Stops: none.
- Marker note: the U4, U5, and U6 RED markers share one second. One loop of runs showed all three, and the build log carries the standing waiver.
- Inherited failures: the tutorial voice case fails on this machine, as it did before this run. CI runs it.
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
