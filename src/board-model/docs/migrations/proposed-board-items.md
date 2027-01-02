---
title: "Migration proposal: board items"
summary: "Adds an items root to each canvas document for shapes, strokes, free text, and plain stickies. Additive and non-destructive."
status: "proposed"
version: "0.40.0"
---
# Migration proposal - board items

**Component:** board-model
**Feature:** 0000233-board-items-model
**Migration ID:** M-015
**Schema version:** 0.39.0 to 0.40.0
**Destructive:** no
**Decision:** ADR-0240, decided by the agent as an additive change

## Change

Each canvas document gains one root, `items`, a `Y.Map` of nested maps keyed by UUID. A canvas holds at most 20,000 items.

| Field | Type | Nullable | Default | Constraints |
|-------|------|----------|---------|------------|
| id | string | no | none | The entry key, a UUID |
| type | string | no | none | `shape`, `stroke`, `text`, or `sticky` |
| x, y | number | no | none | Finite coordinate |
| width, height | number | no | none | 1 to 100,000 |
| z | number | no | none | Finite |
| color | string | no | none | One of the 12 palette names |
| createdAt | number | no | none | Finite, 0 or more |
| locked | boolean | yes | absent | Only `true` |
| batch, author | string | yes | absent | The marks of ADR-0197 |
| shape | string | shape only | none | One of the 8 shape names |
| text | string | shape, text, sticky | none | At most 2,000 code points |
| points | number list | stroke only | none | 4 to 2,000 finite numbers, an even count |
| tool | string | stroke only | none | `pen` or `highlighter` |
| thickness | number | stroke only | none | 1 to 64 |
| fontSize | number | text only | none | 12 to 120 |

`checkRoots` allows the new root. The update check refuses a bad field, a field of another type, list content, or a change past the cap.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A missing root reads as an empty list.
- The root appears only when a writer adds its first item.
- `board-model` functions write the root. The invariant that only `board-model` writes the document holds.
- A server older than 0.66.0 refuses an update that writes the root, so the live server updates before anyone draws.
