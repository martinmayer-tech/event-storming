---
title: "Migration proposal: add sticky kind"
summary: "Adds an optional kind field to each sticky in a canvas document. Additive and non-destructive."
status: "proposed"
version: "0.2.0"
---
# Migration proposal - add sticky kind

**Component:** sync-server
**Feature:** 0000002-eventstorming-stickies
**Migration ID:** M-002
**Schema version:** 0.1.0 to 0.2.0
**Destructive:** no
**Decision:** ADR-0007, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map of a canvas document gains one field.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| kind | string | yes, on stickies from 0.1.0 | `domain-event` on read | One of the eight ids in `STICKY_KINDS` (ADR-0006) |

The change adds no table, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. `board-model` reads a missing `kind` as `domain-event`.
- New stickies always carry `kind`. `addSticky` writes `domain-event` when the caller names no kind.
- `updateSticky` and `deleteSticky` write through `board-model` only. The invariant "Only `board-model` functions write the `stickies` map" holds.

## Compatibility

- A canvas from 0.1.0 loads with no change and shows each sticky as a domain event.
- A 0.1.0 client ignores `kind`. The project runs only locally, so no such client stays in use.

## Backup plan

The sync server holds documents in memory until roadmap row 4. A restart already clears them, so no backup applies. Row 4 adds persistence and carries this field into its PostgreSQL schema.

## Rollback

Revert the `board-model` change. Old code ignores the extra field, so documents need no change.

## Data contract update

On merge, the living docs unit adds the `kind` row to the Sticky table of `src/sync-server/docs/data-contract.md`. It also adds the migration row `M-002 | 0.2.0 | Add sticky kind | applied | no`.
