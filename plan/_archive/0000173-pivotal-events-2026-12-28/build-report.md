# Build report - 0000173-pivotal-events

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 343 | 0 |
| P1 Plan | 0 | primary | 0 | 5 | 0 |
| P2 Implement | 0 | primary | 41 | 2495 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000173-pivotal-events

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 343 | 0 |
| P1 Plan | 0 | primary | 0 | 5 | 0 |
| P2 Implement | 0 | primary | 41 | 2495 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 0 | 0 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.
- P3 shows 0 s because the suites, the specs, and the records ran inside P2, beside U7.

# Build Report - 0000173-pivotal-events

**Run speed:** standard

## Agent assessment

- Scope: one run shipped the bundle of three roadmap rows: 0000173 pivotal events, 0000174 lanes, labels, and frames, and 0000182 connectors.
- Parallelism: none. Every unit writes the build log, so the agent worked alone.
- Self-corrections: 3. CI found the wider dock put **Tutorial** under the open side column, so the column now stops above the dock. The first frame drag in the browser pressed a sticky beside the short title bar, so the title bar now spans the frame. The rail structure icons lost to a broader CSS rule, and the icon rules now carry the higher weight.
- Plan change: none. Seven units ran in order, each with RED, GREEN, and Done markers.
- Stops: none.
- Inherited failures: 19 Playwright tests fail on this machine on main too. CI runs them on its own stack.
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
| code | inline | 7 | 0 |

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
| code | inline | 7 | 0 |
