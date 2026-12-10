---
title: "Verification Report - 0000018-bounded-history-writes"
summary: "Execution evidence for the bounded history writes."
---
# Verification Report - 0000018-bounded-history-writes

## Setup

- The agent started PostgreSQL 16 in Docker on port 5433, with a separate `es_verify` database.
- A script in the scratchpad started `createSyncServer` once to run the migrations. It then drove `createHistoryRecorder` with `createPostgresHistoryStore` and a Yjs document.
- A second database client held `lock table canvas_history in access exclusive mode`, so every history write waited, as on a lagging database.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: queued updates coalesce | Script run against PostgreSQL | verified | One add and 300 drag frames by one actor, all while locked. After the release, the sticky held one row: action `add`, excerpt "frame 300". The store took one append and one merge for it. |
| AC-2: each canvas queue holds at most 1,000 writes | Script run against PostgreSQL | verified | 1,100 more adds followed while locked. The log showed `history-dropped` with `dropped: 1` while locked, then `dropped: 102` at the drain. The store took 1,000 writes and the table held 999 rows. Heap stood at 30.9 MB while locked. |
| AC-3: one trim per 100 inserts, never more than 10,000 rows | Database test run | verified | `src/sync-server/test/history-store.test.ts:100` ran against PostgreSQL. Counts read 10,000, then 9,901, then 10,000 after 99 more. A new store trimmed on its first insert. |

No criterion is not-verifiable.
