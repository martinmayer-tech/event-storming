# Changelog (0000087-memory-canvas-unload, 12 DEC 2026)

**Feature:** Memory canvas unload
**Version:** 0.24.42 (sync-server 0.18.16)
**PR:** [#89](https://github.com/martinmayer-tech/event-storming/pull/89). The north-star skill sets the link in its post-merge commit.

## What changed

- With `SYNC_STORAGE=memory`, a memory document store keeps each canvas state until a restart.
- A canvas now keeps its stickies and phase after its last client leaves.
- Memory mode logs `canvas-loaded` and `canvas-stored` as PostgreSQL mode does.
- ADR-0103 records the store and retires quirk Q-22.

## Why

The contract says memory mode keeps canvases until a restart. Without a store, Hocuspocus dropped a canvas when it unloaded, while history still listed the lost changes.

## Deviations

- None.

## Validation results

- The clean clone passed 1182 tests and skipped 1. Playwright passed 40.
- A real-server probe compared the old and new canvas 12 s after a REST write.

## Skipped phases

None.
