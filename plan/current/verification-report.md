# Verification Report - 0000143-database-test-stability

## Started

- A Docker container ran PostgreSQL 16 for every database run.
- A background loop paused the container for 4.4 s every 8.4 s, 40 times, during a full sync-server run.
- A clean clone of the commit ran the full suite with the database.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: tie tests compare by text | Vitest with a frozen clock | verified | Before the fix, the kind filter test failed 5 times in 6 with `Date.now` frozen. After the fix, 6 runs in a row passed. |
| AC-2: database tests survive pauses | Vitest under `docker pause` | verified | The full sync-server run under 40 pauses gave 420 passed, 1 skipped, 0 failed. Earlier runs under pauses failed in `update-check.test.ts` and `api.test.ts`. |

## Clean clone

- Full suite with the database: 1,330 passed, 0 failed, 1 skipped.
