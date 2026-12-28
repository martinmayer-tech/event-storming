---
title: "Migration proposal: glossary kind, rephrase flag, and wrap-up tick"
summary: "Adds the glossary sticky kind, an optional rephrase flag on each sticky, and the askedMissing key in the workshop root. Additive and non-destructive."
status: "proposed"
version: "0.16.0"
---
# Migration proposal - glossary kind, rephrase flag, and wrap-up tick

**Component:** sync-server
**Feature:** 0000176-book-tutorial
**Migration ID:** M-013
**Schema version:** 0.15.0 to 0.16.0
**Destructive:** no
**Decision:** ADR-0193, decided by the agent as an additive change

## Change

`STICKY_KINDS` gains `glossary` as its thirteenth id, after `label`. Every stored kind keeps its place.

Each nested sticky `Y.Map` in the `stickies` map gains one optional field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| rephrase | boolean | yes | none, absent until set | Only `true`. A write of `false` deletes the key. |

The `workshop` root gains the key `askedMissing`. The update check takes only `true`, and only an owner changes the root, as ADR-0191 set out.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A missing flag reads as not flagged, and a missing `askedMissing` reads as not ticked.
- `board-model` functions write the new kind, flag, and key. The invariant that only `board-model` writes the document holds.
- The `canvas_documents` rows keep their stored Yjs state. The new data travels inside that state, so no SQL migration file applies.
- The canvas file keeps the `rephrase` flag and the `glossary` kind.

## Rollback

An older server refuses an update that writes the `glossary` kind, the `rephrase` flag, or the `askedMissing` key. Its update check does not know them. Rolling back the server therefore needs the clients rolled back too. Stored documents stay readable by the newer code.
