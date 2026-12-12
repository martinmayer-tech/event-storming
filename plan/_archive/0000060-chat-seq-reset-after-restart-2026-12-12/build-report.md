# Build report - 0000060-chat-seq-reset-after-restart

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 69 | 0 |
| P1 Plan | 0 | primary | 0 | 21 | 0 |
| P2 Implement | 0 | primary | 5 | 344 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 179 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000060-chat-seq-reset-after-restart

## Agent assessment

- **Parallelism:** the docs pass subagent ran in the background during the Playwright run.
- **Self-corrections:** 2.
  - The lower-seq test first reused a shown `seq`, so it tested a clash. Avoidable: pick fixture numbers from the rule under test.
  - Naming both chat ADRs ran the overview and graph over their word limits. Avoidable: run `docs-check check` before the commit.
- **Improvement suggestions:**
  - P1: list `src/e2e/tests-verify/` in the design whenever P3 plans a browser check.
  - P3: a two-member restart check would verify the catch-up case live.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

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
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |
