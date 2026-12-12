# Build report - 0000064-far-sticky-centre

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 108 | 0 |
| P1 Plan | 0 | primary | 1 | 72 | 0 |
| P2 Implement | 0 | primary | 13 | 783 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 178 | 0 |
| P4 Ship | 0 | primary | 0 | 10 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000064-far-sticky-centre

## Agent assessment

- **Parallelism:** U2 to U4 shared a batch but ran one after the other inline. The docs pass subagent ran in the background during the Playwright run.
- **Self-corrections:** 3.
  - The plan missed the edit form as a write path. Avoidable: grep every `updateSticky` caller and every coordinate field before the plan.
  - The edit form's native `max` blocked **Save** for an older far sticky. Avoidable: test the older-data case with the first change.
  - The first probe runs skipped the scroll step before a drag. Avoidable: reuse the e2e helper whole.
- **Improvement suggestions:**
  - P1: list each caller of a changed check as a branch-point read.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-002 (U6), the native bound on the edit form.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-002) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 5 | 1 |
| content | inline | 1 | 0 |
