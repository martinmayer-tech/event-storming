---
title: "Verification Report - 0000093-progress-length-unit"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000093-progress-length-unit

## Started

- The hunt pass 8 probe `progress.mts` started the sync server on the memory store with a local key set and a Yjs client.

## Run

1. Old code: a step id of 40 emoji and an event name of 20 emoji each got 400 `invalid-body`.
2. New code: both got 204, and a GET read the event name back.
3. The route test saves 64 emoji in a step id and 32 in an event name. One more emoji in either gets 400.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and route test | verified | Steps 1 to 3. `src/sync-server/test/tutorial-progress-api.test.ts:178`. |
