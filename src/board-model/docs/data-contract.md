---
title: "Data Contract: Board Model"
summary: "Defines the canvas JSON format, version 1, that board-model owns."
status: "active"
version: "0.4.0"
---
# Data Contract - Board Model

**Component:** board-model
**Feature:** 0000004-persistence-export
**Owner:** board-model
**Schema Version:** 0.4.0

> The format below defines the canvas file. The canvas document schema stays in `src/sync-server/docs/data-contract.md`.

## Tables

`board-model` holds no SQL tables. It owns one file format (ADR-0012).

### Canvas file

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| format | string | no | none | Equals `eventstorming-canvas` |
| version | number | no | none | Equals `1` |
| canvasId | string | no | none | Matches `^[a-z0-9-]{1,64}$` |
| exportedAt | string | no | export time | ISO 8601 timestamp. Import checks only that it is a string. |
| stickies | array of Sticky | no | `[]` | At most 10,000 entries. Ids are unique. |

### Sticky entry

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | none | A UUID. Unique in the file. |
| kind | string | no | none | One of the eight ids in `STICKY_KINDS` |
| text | string | no | none | 0 to 500 characters |
| x | number | no | none | Finite |
| y | number | no | none | Finite |
| createdAt | number | no | none | Finite and 0 or more, in milliseconds since the epoch |

**Indexes:**
- None. Export writes stickies in `listStickies` order.

**Relationships:**
- Each file holds the stickies of one canvas.

## Invariants

- The whole file must pass `parseCanvasJson` before any write. A failure writes nothing.
- A file over 5,242,880 characters, or with more than 10,000 stickies, fails.
- Parse drops keys it does not know, so a parsed sticky holds six keys.
- Import adds a sticky only when its id is absent. It keeps the id and `createdAt`. It never changes a sticky that exists.
- Export never writes to the document.
- A change to the format needs a new `version` and a reader for version 1.

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.4.0 | Canvas JSON format version 1 | applied | no |
