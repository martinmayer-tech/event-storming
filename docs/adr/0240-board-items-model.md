---
title: "ADR 0240: One item model for shapes, strokes, text, and plain stickies"
summary: "Items live in one Yjs root keyed by UUID, each a flat map with a type. One table of field rules per type drives the check, the parsers, the file, and the agent tools, so later bundles add a type or a field in one place."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0240 - One item model for shapes, strokes, text, and plain stickies

**Feature:** 0000233-board-items-model
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T07:03:53Z

## Context

ADR-0237 puts a general item model first in the twenty-second goal. Shapes, drawings, free text, and plain stickies land in this bundle. Connectors, tables, images, comments, tags, rich text, and export build on the model later. The board holds stickies in their own root and the board objects of ADR-0190 in three more. Each root has a field table in `schema.ts` that the sync server checks.

## Options for the store

1. **A root per item type.** Each type would need its own observer, undo scope, REST routes, and MCP tools. A connector to "any item" would search several roots.
2. **One `items` root with a `type` field.** One observer, one set of routes, and one id space. A later type adds a row to a table.
3. **Items as stickies with new kinds.** Stickies carry EventStorming rules: kinds, votes, the legend, reports, and the format guide. A stroke or a shape fits none of them.

## Decision

The agent chose option 2.

- The root `items` is a `Y.Map` of flat `Y.Map` entries keyed by UUID. A canvas holds at most 20,000 items.
- Every item holds `id`, `type`, `x`, `y`, `width`, `height`, `z`, `color`, and `createdAt`. The agent batch marks `batch` and `author` of ADR-0197 stay optional, and so does `locked`, stored only as `true`.
- The types and their own fields:
  - `shape`: `shape`, one of the shape library names, and `text`.
  - `stroke`: `points`, `tool` (`pen` or `highlighter`), and `thickness`.
  - `text`: `text` and `fontSize`.
  - `sticky`: `text`.
- Sizes run from 1 to 100,000 canvas pixels. Text holds at most 2,000 code points. A stroke holds 2 to 1,000 points.
- `z` orders drawing. A new item takes one more than the highest `z`. The list sorts by `z`, then by creation time.
- `ITEM_FIELD_RULES` in `board-model/src/items.ts` maps each type to its field rules. The update check, the REST parsers, the canvas file reader, and the snapshot copy all read it.
- Only `board-model` functions write an item: `addItem`, `updateItem`, `deleteItems`, and `listItems`.

### How later bundles build on it

- A connector to an item stores the item id in `from` or `to`, since items and stickies share one UUID space.
- An image, a table, or a link preview is a new type with its own row in the table.
- Tags, comments, and rich text add optional fields or a root keyed by item id.
- Export reads `listItems` for the SVG and CSV writers.

## Consequences

- People and agents write every new kind of board content through one path, and the server checks each entry.
- The sticky paths and EventStorming rules stay as they are.
- A plain sticky takes no vote or reaction until later bundles extend those roots to items.
- The file, snapshot, image, and undo code each gain one more root to read.
