---
title: "Migration proposal: board snapshots"
summary: "Adds the canvas_snapshots table, which keeps the board document as it stood at a point in time. Additive and non-destructive."
status: "proposed"
version: "0.20.0"
---
# Migration proposal - board snapshots

**Component:** sync-server
**Feature:** 0000198-export-snapshots
**Migration ID:** M-017
**Schema version:** 0.19.0 to 0.20.0
**Destructive:** no
**Decision:** ADR-0210, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/011_canvas_snapshots.sql` adds one table and one index. The data contract lists every column of `canvas_snapshots`.

- Each row holds the Yjs state of one board document, at most 8 MiB, with its name, step, format, saver, and sticky count.
- `board_hash` lets an automatic save skip a board that matches the newest snapshot.
- The index `canvas_snapshots_canvas_created_idx` on `(canvas_id, created_at desc)` serves the list, the count, and the replace of the oldest automatic snapshot.
- The reference to `canvases` cascades, so a deleted canvas takes its snapshots.

The change drops nothing, renames nothing, and alters no existing table. It needs no human approval.

## Data steps

- No step rewrites stored data. A canvas starts with no snapshots.
- The memory store keeps the same fields in memory, under the same caps.

## Rollback

The rollback drops `canvas_snapshots` and its index. It deletes every saved snapshot, so a rollback is destructive and needs human approval.
