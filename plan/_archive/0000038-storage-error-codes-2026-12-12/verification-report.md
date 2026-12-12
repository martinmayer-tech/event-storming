---
title: "Verification Report - 0000038-storage-error-codes"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000038-storage-error-codes

## Started

- A scratch PostgreSQL database, `eventstorming_verify`, dropped after the run.
- A sync server from `createSyncServer` on that database, with test keys, on a free port. A `tsx` script in the scratchpad sent real HTTP requests and captured the log.

## Run

1. A signed-in person stored progress on canvas `verify-a`, and the server answered 204.
2. The agent renamed the tables `tutorial_progress` and `canvas_history`, so each query failed.
3. The person read progress, stored progress, and read history. The agent read the log lines.
4. The agent renamed the tables back, stopped the server, and dropped the database.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | HTTP API and log | verified | Each of the three calls answered 500 `server-error`. Each logged one `storage-error` line with `canvasId` `verify-a` and code `42P01`, before its `api-error` line. |
| REQ-001 AC-2 | Log inspection | verified | Each `storage-error` line held only `event`, `canvasId`, and `code`. No line held the subject, the record, or the connection string. |
