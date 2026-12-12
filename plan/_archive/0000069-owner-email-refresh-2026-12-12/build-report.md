# Build report - 0000069-owner-email-refresh

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 68 | 0 |
| P1 Plan | 0 | primary | 0 | 55 | 0 |
| P2 Implement | 0 | primary | 6 | 379 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 168 | 0 |
| P4 Ship | 0 | primary | 0 | 13 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000069-owner-email-refresh

## Agent assessment

- **Parallelism:** two code units ran in order in one batch, then the docs unit. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 3.
  - A PostgreSQL test run overlapped the baseline suite. The baseline still passed. Avoidable: run only memory tests until the baseline ends.
  - The U2 RED marker landed after the commit, so the mark script refused GREEN in the same second. Avoidable: mark RED right after the failing run.
  - Two report cites named the wrong test line. Avoidable: grep the line numbers before writing cites.
- **Improvement suggestions:**
  - P2: mark RED in the same command as the failing test run.
  - P3: write cites from a grep of the feature id.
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
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
