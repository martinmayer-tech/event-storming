# Build report - 0000045-share-panel-fresh-list

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 35 | 0 |
| P1 Plan | 0 | primary | 0 | 36 | 0 |
| P2 Implement | 0 | primary | 6 | 382 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 168 | 0 |
| P4 Ship | 0 | primary | 0 | 14 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000045-share-panel-fresh-list

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while Playwright ran. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 1. The first edit used `useRef` without its import. A typecheck before the commit would have caught it, so it was avoidable.
- **Improvement suggestions:**
  - P2: run the typecheck before the first test run of a unit.
  - P3: the docs pass restored an ADR cite that the agent had cut to fit the word limit. Pass the word limits and dropped cites to the subagent.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1), the missing `useRef` import.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-001) | 2 | ok |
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
| unclassified | unclassified | 0 | 1 |
