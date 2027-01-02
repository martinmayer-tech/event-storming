---
title: "Migration proposal: canvas files"
summary: "Adds the canvas_files table, which stores uploaded images and files per canvas. Additive and non-destructive."
status: "proposed"
version: "0.21.0"
---
# Migration proposal - canvas files

**Component:** sync-server
**Feature:** 0000246-images-and-files
**Migration ID:** M-021
**Schema version:** 0.20.0 to 0.21.0
**Destructive:** no
**Decision:** ADR-0252, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/014_canvas_files.sql` adds one table and one index. The data contract lists every column of `canvas_files`.

- Each row holds one stored file of at most 10 MiB, with its canvas, kind, media type, name, size, image size, uploader, and time.
- `canvas_id` references `canvases (canvas_id)` with `on delete cascade`, so a deleted canvas takes its files.
- An index on `canvas_id` serves the quota count and the listing.

## Data steps

- No step rewrites stored data. Every statement may run again.
- The hourly `pg_dump` carries the table, so backups, the drill, offsite copies, and the rebuild cover it with no script change.
- Undoing the update restores a backup from before this file. That restore keeps the table, which the old server ignores.
