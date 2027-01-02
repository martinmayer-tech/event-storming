---
title: "Data Contract: Board Model"
summary: "Defines the canvas JSON format, version 2 with a reader for version 1, that board-model owns."
status: "active"
version: "0.16.3"
---
# Data Contract - Board Model

**Component:** board-model
**Feature:** 0000010-pain-points-tech-notes
**Owner:** board-model
**Schema Version:** 0.10.0

> The format below defines the canvas file. The canvas document schema stays in `src/sync-server/docs/data-contract.md`.

## Tables

`board-model` holds no SQL tables. It owns one file format (ADR-0012, ADR-0024).

### Canvas file

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| format | string | no | none | Equals `eventstorming-canvas` |
| version | number | no | none | Export writes `2`. The parser reads `1` and `2`. |
| phase | string | yes | absent | Version 2 only. One of `big-picture`, `process-modelling`, `software-design`. Export always writes it. |
| canvasId | string | no | none | Matches `^[a-z0-9-]{1,64}$` |
| exportedAt | string | no | export time | ISO 8601 timestamp. Import checks only that it is a string. |
| stickies | array of Sticky | no | `[]` | Any count under the file cap (ADR-0112). Ids are unique. |

### Sticky entry

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | none | A UUID. Unique in the file. |
| kind | string | no | none | One of the eight ids in `STICKY_KINDS` |
| text | string | no | none | 0 to 500 characters |
| x | number | no | none | Finite, from -1e8 to 1e8 (ADR-0080) |
| y | number | no | none | Finite, from -1e8 to 1e8 (ADR-0080) |
| createdAt | number | no | none | Finite and 0 or more, in milliseconds since the epoch |
| note | string | yes | absent | Version 2 only. 0 to 500 characters. Export writes it only for a sticky that holds one. Parse reads "" as no note. |
| tags | array of string | yes | absent | 1 to 10 names of 1 to 32 code points, with no comma and no control, line separator, or direction character. Names are unique without regard to case (ADR-0250). |

### Item entry

A version 2 file may hold an optional `items` list (ADR-0240). Export writes it only when the canvas holds items.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | none | A UUID. Unique in the file. |
| type | string | no | none | `shape`, `stroke`, `text`, `sticky`, `topic` (ADR-0248), `image`, `file`, `link`, or `table` (ADR-0252 to ADR-0254) |
| x, y, width, height, z | number | no | none | The ranges of `ITEM_FIELD_RULES` |
| color | string | no | none | One of the 12 names in `ITEM_COLOURS` |
| createdAt | number | no | none | Finite and 0 or more |
| locked | boolean | yes | absent | Only `true` |
| shape, text, points, tool, thickness, fontSize | varies | by type | none | The fields of its type only |
| parent, side | string | yes | absent | A topic only. `parent` is the UUID of another topic, and `side` is `left` or `right` |
| tags | array of string | yes | absent | As on a sticky (ADR-0250) |
| file, name, size | varies | by type | none | An `image` holds `file` and `name`. A `file` holds `file`, `name`, and `size`. `file` is the UUID of a stored board file, and `name` holds 1 to 200 code points with no control, path, or direction character |
| url, title, description, site, image | string | by type | none | A `link` holds an http or https `url` of at most 2,048 characters. `title`, `description`, and `site` cap at 200, 300, and 80 code points. `image` is the UUID of the stored preview |
| cells | array of array of string | by type | 3 by 3 empty | A `table` only: 1 to 50 rows of the same count of 1 to 20 cells. A cell holds at most 500 code points, and a table 20,000 |

### Connector entry

A version 2 file may hold an optional `connectors` list (ADR-0190). Each end names a sticky or an item of the file (ADR-0243).

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | none | A UUID. Unique in the file. |
| from, to | string | no | none | Two different UUIDs, each a sticky or an item |
| createdAt | number | no | none | Finite and 0 or more |
| style | string | yes | absent, read as `straight` | `straight`, `elbow`, or `curved` |
| arrow | string | yes | absent, read as `end` | `end`, `start`, `both`, or `none` |
| label | string | yes | absent | 1 to 120 code points, trimmed, no control character |

**Indexes:**
- None. Export writes stickies in `listStickies` order, with each coordinate clamped into the range (ADR-0082).

**Relationships:**
- Each file holds the stickies of one canvas.

## Invariants

- The whole file must pass `parseCanvasJson` before any write. A failure writes nothing.
- A file over 5,242,880 characters fails. No sticky count cap applies (ADR-0112).
- Parse drops keys it does not know, so a parsed sticky holds six keys, plus `note` when a version 2 sticky has one.
- Parse drops `phase` and `note` from a version 1 file, as version 1 defines neither.
- Import sets the canvas phase when the file names one. A file with no phase leaves the canvas phase as it stands.
- Import adds a sticky only when its id is absent. It keeps the id and `createdAt`. It never changes a sticky that exists.
- Export never writes to the document.
- A change to the format needs a new `version` and a reader for each older version. An optional list, such as `items`, stays at version 2.
- The document root `items` holds at most 20,000 items. Only `board-model` functions write it (M-015).
- Deleting an item deletes the connectors at it in the same transaction (M-018).
- A write to a topic lays its whole mind map out again in the same transaction. Deleting a topic deletes its branch (M-019).
- An empty tag list deletes the `tags` field, so no entry holds `[]` (M-019).

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.4.0 | Canvas JSON format version 1 | applied | no |
| M-007 | 0.10.0 | Canvas JSON format version 2: optional `phase` and optional sticky `note` (ADR-0024) | applied | no |
| M-015 | 0.40.0 | The `items` root and the optional file list `items` (ADR-0240) | proposed | no |
| M-018 | 0.41.0 | Optional connector `style`, `arrow`, and `label`, and connector ends on items (ADR-0243) | proposed | no |
| M-019 | 0.42.0 | Optional `tags` on stickies and items, and the `topic` item type with `parent` and `side` (ADR-0248, ADR-0250) | proposed | no |
| M-020 | 0.43.0 | The `image`, `file`, `link`, and `table` item types, and Markdown marks in text (ADR-0251 to ADR-0255) | proposed | no |
