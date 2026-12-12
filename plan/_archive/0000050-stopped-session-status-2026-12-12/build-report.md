# Build report - 0000050-stopped-session-status

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 47 | 0 |
| P1 Plan | 0 | primary | 0 | 37 | 0 |
| P2 Implement | 0 | primary | 6 | 374 | 0 |
| P3 Validate and Accept | 0 | primary | 2 | 166 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000050-stopped-session-status

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while the agent wrote the reports. U1 and U2 ran in sequence, because the docs describe the code.
- **Self-corrections:** 0.
- **Improvement suggestions:**
  - P3: reuse scratch browser specs across related rows. The 0000046 spec needed one added line here.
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
