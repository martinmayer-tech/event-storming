# Build report - 0000208-backup-restore-drill

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 1 | primary | 0 | 0 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 37 | 2260 | 0 |
| P3 Validate and Accept | 0 | primary | 50 | 3035 | 0 |
| P4 Ship | 0 | primary | 1 | 69 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000208-backup-restore-drill

## Agent assessment

- Scope: bundle 8 of the twentieth goal. A drill proves each daily backup, the heartbeat needs it, and a restore epoch stops stale tabs (ADR-0214).
- Records: the run kept no log. The final pass wrote this one from the commit times, so the phase times are the commit times.
- Known limits: the drill restores into an empty server, so it can't find a backup that fails on a newer schema.
- Parallelism: none recorded.
- Self-corrections: 2. A passive ADR sentence and a test session without readOnly.
- Screenshots: `goal20-final-restore-notice.png` shows the notice after a reload. The spec set the flag by hand, because the local run has no restore.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | 638 (run 52750637445) | 420 | breach |

Breaches: 1. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

No dispatched units.
