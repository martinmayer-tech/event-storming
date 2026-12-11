# Build report - 0000026-tutorial-engine

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 2 | 137 | 0 |
| P1 Plan | 0 | primary | 2 | 126 | 0 |
| P2 Implement | 0 | primary | 9 | 563 | 0 |
| P3 Validate and Accept | 1 | primary | 4 | 250 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000026-tutorial-engine

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. P2 ran its 5 units in sequence, because the store and the panel import the engine types.
- **Self-corrections:** 1, in P2. The canvas-web suite caught it before P3.
- **Improvement suggestions:**
  - P0: the first baseline ran in a clean clone with no install. The baseline command should run `pnpm install` first, as the P3 run did.
  - P1: the test impact scan should grep for page-wide selectors such as `[aria-live="polite"]`, not only for imports and names.
  - P2: the browser spec passed at its first run, because U3 shipped the panel. A browser spec should land before its panel unit, or run a mutation check, as this run did.
- **Stops and rework:**
  - Stops: none.
  - `Rework: REQ-003 (U3)`: a second polite live region broke `keyboard-move.test.tsx`. Avoidable with a grep for live region selectors in the test impact scan.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-003) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 4 | 1 |
| content | inline | 1 | 0 |
