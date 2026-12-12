---
title: "Verification Report - 0000089-history-merge-kind"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000089-history-merge-kind

## Started

- The hunt pass 7 probe `histkind2.mts` started the sync server on the memory store with a local key set.
- It changed sticky kinds over REST within 5 s and read `GET /history`.

## Run

1. Old code: an add as `domain-event` and a change to `command` left `domain-event` in the merged entry. Two later changes to `command` and `policy` left `command`.
2. New code: the merged entries held `command` and `policy`, as the stickies did.
3. The recorder test passed, and the store tests passed on memory and on PostgreSQL.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and recorder test | verified | Steps 1 and 2. `src/sync-server/test/history.test.ts:374`. |
| REQ-001 AC-2 | Store tests | verified | Step 3. `src/sync-server/test/history.test.ts:355` and `src/sync-server/test/history-store.test.ts:191`. |
