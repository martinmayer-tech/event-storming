# Build report - 0000200-dense-layout

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 24 | 0 |
| P1 Plan | 0 | primary | 0 | 18 | 0 |
| P2 Implement | 0 | primary | 17 | 1020 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 242 | 0 |
| P4 Ship | 0 | primary | 11 | 660 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000200-dense-layout

**Run speed:** standard

## Agent assessment

- Scope: the human said real walls are dense, and stickies often overlap. The run packed agent batches with seeded offsets and tightened Tidy up.
- Scope changes: none during P2.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 2. A density test bound missed a pivotal event's clear column, and a second tidy moved a pivotal event's hotspot to the next event.
- Stops: none.
- The agent ran 11 specs in local Playwright on Chromium, and they passed. `agent-tokens-batches.spec.ts` failed locally on the account service, outside this change. CI ran every browser.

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
| code | inline | 5 | 0 |
| docs | inline | 1 | 0 |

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
| code | inline | 5 | 0 |
| docs | inline | 1 | 0 |
