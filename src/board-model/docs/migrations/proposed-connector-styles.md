---
title: "Migration proposal: connector styles"
summary: "Adds three optional fields to each connector entry and lets a connector end name an item. Additive and non-destructive."
status: "proposed"
version: "0.41.0"
---
# Migration proposal - connector styles

**Component:** board-model
**Feature:** 0000237-connector-styles
**Migration ID:** M-018
**Schema version:** 0.40.0 to 0.41.0
**Destructive:** no
**Decision:** ADR-0243, decided by the agent as an additive change

## Change

Each entry of the `connectors` root may hold three more fields. `from` and `to` may name an item as well as a sticky.

| Field | Type | Nullable | Default | Constraints |
|-------|------|----------|---------|------------|
| style | string | yes | absent, read as `straight` | `straight`, `elbow`, or `curved` |
| arrow | string | yes | absent, read as `end` | `end`, `start`, `both`, or `none` |
| label | string | yes | absent | 1 to 120 code points, trimmed, no control character |

The update check refuses any other value. The change adds no root, no SQL table, no column, and no index. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. An old connector reads as a straight arrow with a head at the end.
- `board-model` functions write the fields. The invariant that only `board-model` writes the document holds.
- A server older than 0.67.0 refuses an update that writes a new field, so the live server updates before anyone styles a connector.
