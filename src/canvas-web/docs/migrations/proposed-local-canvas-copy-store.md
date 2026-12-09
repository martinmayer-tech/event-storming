---
title: "Migration proposal: local canvas copy store"
summary: "Adds browser IndexedDB databases that hold a local copy of each canvas. Additive and non-destructive."
status: "applied"
version: "0.6.0"
---
# Migration proposal - local canvas copy store

**Component:** canvas-web
**Feature:** 0000006-sync-resilience
**Migration ID:** M-001
**Schema version:** none to 0.6.0
**Destructive:** no
**Decision:** ADR-0017, decided by the agent as an additive change

## Change

canvas-web creates one IndexedDB database per subject and canvas, named `es-canvas:{subject}:{canvasId}`. `y-indexeddb` 9.0.12 owns its object stores:

| Store | Content |
|-------|---------|
| `updates` | Yjs updates of the canvas document |
| `custom` | The key `role`, which holds `editor` or `viewer` |

No server table changes. The sync server stays the owner of canonical canvas documents.

## Data impact

- A browser with no copy starts empty. The first sync creates the copy.
- Sign-out deletes every `es-canvas:` database in the browser profile. A `forbidden` refusal deletes one canvas's database.

## Rollback

Remove the store module. Old databases hold only copies of server data, so deleting them loses no synced work.
