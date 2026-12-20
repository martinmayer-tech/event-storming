# Verification Report - 0000143-database-test-stability

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16 three times in a row. An earlier series had 1 failure in its third run, when the VM stalled for more than 30 s. The longer waits followed that run.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: stickies keep creation order | Vitest | verified | test/board-model.test.ts: 200 stickies made at once list in order, and `nextCreatedAt` follows a clock that moved back. The order test failed before the fix. |
| AC-2: a paused database fails no test | Vitest | verified | Three full suites in a row passed. With the database paused for 4.5 s of every 6 s, 39 of 40 cases passed under the old limits. |
