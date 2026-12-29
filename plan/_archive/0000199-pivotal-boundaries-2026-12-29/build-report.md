# Build report - 0000199-pivotal-boundaries

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 184 | 0 |
| P1 Plan | 0 | primary | 0 | 5 | 0 |
| P2 Implement | 0 | primary | 22 | 1331 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 243 | 0 |
| P4 Ship | 0 | primary | 10 | 637 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000199-pivotal-boundaries

**Run speed:** standard

## Agent assessment

- Scope: the human said the Pivotal events lane did not follow the book. The run replaced it with a dashed boundary line across the whole board.
- Scope changes: during P2 the human removed the tape mark and the frame connectors. They added freeform guidance, text that fits each sticky, turned diagonal text, and concise text.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 2. The first line test missed a redraw after a zoom, and a test helper read the fake layer's unset scale.
- Stops: none.
- The agent ran `board-objects.spec.ts` in local Playwright on Chromium, and it passed. CI ran every browser.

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
| docs | inline | 1 | 0 |
