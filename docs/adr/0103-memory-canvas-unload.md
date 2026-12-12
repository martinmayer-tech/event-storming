---
title: "ADR 0103: Memory canvas unload"
summary: "Memory mode keeps each canvas state in a map, so a canvas survives its unload."
status: "accepted"
component: "sync-server"
version: "0.18.16"
---
# ADR-0103 - Memory canvas unload

**Feature:** 0000087-memory-canvas-unload
**Decided by:** agent
**Date:** 2026-12-12T22:19:52Z

## Context

With `SYNC_STORAGE=memory`, Hocuspocus had no store. A canvas lost its stickies and phase when its last client left. The contract says memory mode keeps canvases until a restart. Quirk Q-22 recorded the loss for a REST write.

## Decision

- Without `databaseUrl`, a memory document store gives Hocuspocus the load and store hooks.
- The store keeps the full Yjs state per canvas until a restart.
- Both modes use the same store timing and the same `canvas-loaded` and `canvas-stored` logs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep each memory canvas loaded | No store code | Each canvas keeps its update check shadow and timers | More memory per canvas |
| Keep quirk Q-22 | No change | The contract and the behaviour disagree | Loses work in development |

## Consequences

- Quirk Q-22 goes.
- Memory mode grows with each canvas until a restart.
- sync-server moves to 0.18.16.

## Related ADRs

- ADR-0011 - related-to
- ADR-0014 - related-to
