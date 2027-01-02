---
title: "ADR 0254: Tables as an item with a list of rows"
summary: "A table item holds cells as a list of rows of strings. It allows up to 50 rows, 20 columns, and 20,000 code points. One cell edit writes the current cells with that change, so the item stays flat as ADR-0240 asks."
status: "proposed"
component: "board-model"
version: "0.1.0"
---
# ADR-0254 - Tables as an item with a list of rows

**Feature:** 0000248-tables
**Component:** board-model
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T11:30:10Z

## Context

Row 0000248 asks that a person places a table, adds rows and columns, and types in cells. Agents fill it through the MCP server. Items are flat Yjs maps with a field table per type (ADR-0240). A stroke already stores a list value in one field.

## Options

1. **A nested `Y.Map` of cells per table.** Concurrent cell edits merge, but the item is no longer flat. Every reader and the update check need a nested case.
2. **A `cells` field that holds a list of rows of strings.** The item stays flat. Two edits that land in one sync round keep one of them.
3. **A root of cells keyed by table id.** Cells would live apart from their table. Delete, undo, and snapshot copy would need a second root.

## Decision

The agent chose option 2.

- A `table` item holds `cells`, a list of 1 to 50 rows. Each row holds the same count of 1 to 20 strings.
- A cell holds at most 500 code points, and a table at most 20,000. Cells keep line breaks and refuse other control characters.
- Columns share the width and rows share the height. A new table has 3 rows and 3 columns, 360 by 160 pixels.
- `editTableCells(doc, id, edits)` reads the current cells and writes them back with the given cells changed, in one transaction. The page and the `cellEdits` patch field both call it. A cell edit never writes an old copy of other cells.
- `tableInsert` and `tableRemove` add or drop a row or a column at an index, and grow or shrink the box by one row or column.
- Cells take plain text. The board draws each cell clipped to its box.
- A double click or a double tap on a cell opens its editor. Tab moves to the next cell. The toolbar offers **Add row**, **Add column**, **Remove row**, and **Remove column** at the chosen cell.
- The MCP tool `set_table_cells` writes a list of cell edits. `add_item` and `update_item` take whole `cells`.
- Search reads every cell.

## Consequences

- A table lives in one item, so undo, snapshots, files, and delete need nothing new.
- Agents fill many cells in one call.
- Two people who commit one table in the same sync round keep one edit.
- A cell holds no bold or links.
