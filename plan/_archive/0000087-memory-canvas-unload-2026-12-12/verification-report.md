---
title: "Verification Report - 0000087-memory-canvas-unload"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000087-memory-canvas-unload

## Started

- The hunt pass 7 probe `memunload.mts` started the sync server on the memory store with a local key set.
- It set the phase to `software-design` and added a sticky over REST, then waited 12 s for the canvas to unload.

## Run

1. Old code: after 12 s the canvas held 0 stickies and the phase `big-picture`. History still listed the add.
2. New code: after 12 s the canvas held 1 sticky and the phase `software-design`.
3. Server tests passed for an unload and reload, and for a new canvas.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Real-server probe and server test | verified | Steps 1 and 2. `src/sync-server/test/sync-server.test.ts:384`. |
| REQ-001 AC-2 | Server test | verified | Step 3. `src/sync-server/test/sync-server.test.ts:402`. |
