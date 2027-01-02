---
title: "Migration proposal: tags and topics"
summary: "Adds a tags list to stickies and items, and a topic item type with a parent and a side. Additive only."
status: "proposed"
version: "0.42.0"
---
# Migration proposal - tags and topics

**Component:** board-model
**Feature:** 0000241-minimap-and-zoom-to-fit
**Migration ID:** M-019
**Schema version:** 0.41.0 to 0.42.0
**Destructive:** no
**Decision:** ADR-0248 and ADR-0250, additive, by the agent

## Change

Each entry of the `stickies` and `items` roots may hold `tags`. The `items` root takes a fifth type, `topic`, with two fields of its own.

| Field | Type | Nullable | Default | Constraints |
|-------|------|----------|---------|------------|
| tags (sticky, item) | list of strings | yes | absent, read as no tags | 1 to 10 unique names of 1 to 32 code points, as ADR-0250 sets out |
| type `topic` (item) | string | no | none | one more value of `type` |
| text (topic) | string | no | empty | the item text rules of ADR-0240 |
| parent (topic) | string | yes | absent for a root | a UUID |
| side (topic) | string | yes | absent | `left` or `right` |

The update check refuses any other value. The change adds no root, no SQL table, no column, and no index. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. An entry with no tags reads as before.
- `board-model` functions write the fields. The invariant that only `board-model` writes the document holds.
- A server older than 0.68.0 refuses an update that writes a new field. The live server therefore updates before anyone tags an item.
