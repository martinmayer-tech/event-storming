---
title: "Migration proposal: rich content items"
summary: "Adds the image, file, link, and table item types. Item text takes a Markdown subset with no schema change. Additive only."
status: "proposed"
version: "0.43.0"
---
# Migration proposal - rich content items

**Component:** board-model
**Feature:** 0000245-rich-text
**Migration ID:** M-020
**Schema version:** 0.42.0 to 0.43.0
**Destructive:** no
**Decision:** ADR-0251, ADR-0252, ADR-0253, and ADR-0254, additive, by the agent

## Change

The `items` root takes four more values of `type`, each with fields of its own. Text fields keep their rules. The Markdown subset of ADR-0251 lives inside the same strings.

| Field | Type | Nullable | Default | Constraints |
|-------|------|----------|---------|------------|
| type `image`, `file`, `link`, `table` (item) | string | no | none | four more values of `type` |
| file (image, file) | string | no | none | a UUID of a stored board file |
| name (image, file) | string | no | none | 1 to 200 code points, no control character |
| size (file) | number | no | none | a whole number of bytes from 0 to 10,485,760 |
| url (link) | string | no | none | an `http` or `https` address of at most 2,048 characters |
| title (link) | string | no | the host | at most 200 code points |
| description (link) | string | yes | absent | at most 300 code points |
| site (link) | string | yes | absent | at most 80 code points |
| image (link) | string | yes | absent | a UUID of a stored board file |
| cells (table) | list of lists of strings | no | 3 by 3 empty | 1 to 50 rows of 1 to 20 equal-length rows, 500 code points a cell, 20,000 a table |

The update check refuses any other value. The change adds no root, no SQL table, and no index in the document. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. Plain text reads as before.
- `board-model` functions write the fields. The invariant that only `board-model` writes the document holds.
- A server older than 0.69.0 refuses an update that writes a new type. The live server therefore updates before anyone adds one.
