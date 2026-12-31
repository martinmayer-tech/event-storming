# Build report - 0000226-sre-safe-ops

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 7 | 462 | 0 |
| P1 Plan | 0 | primary | 2 | 136 | 0 |
| P2 Implement | 0 | primary | 14 | 886 | 0 |
| P3 Validate and Accept | 0 | primary | 22 | 1336 | 0 |
| P4 Ship | 0 | primary | 0 | 16 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000226-sre-safe-ops

**Run speed:** fast

## Agent assessment

- Scope: three requirements. `update.sh` rolls back a failed release, `rebuild.sh` rebuilds a new server within 20 minutes of script time, and backups run every hour with tiered retention.
- Parallelism: none. One agent wrote the units in order, because U2 to U4 used the scripts of U1. One subagent ran the docs edit pass while CI ran.
- Scope changes: none.
- Self-corrections: 2, both avoidable. A stand-in in `rebuild.test.ts` read each argument apart. The gated job count and the coverage Total missed the new job and test files.
- Stops: none.
- Rework: REQ-002 (U2) for the stand-in, and REQ-002 (U4) for the counts.
- CI: a timing test of sync-server failed once on attempt 1 and passed on its rerun. The branch changes no sync-server file.
- Inherited failures: none. The baseline ran in CI only, because this machine has no pnpm.
- Improvement for P2: run the repository tests of `src/e2e/repo/` after any CI job change, before the first push.
- Improvement for P3: open the PR after the last report, so CI runs once.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-002) | 2 | ok |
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
| unclassified | unclassified | 0 | 1 |
