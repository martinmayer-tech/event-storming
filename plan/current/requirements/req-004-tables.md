---
title: "Requirement: REQ-004 - Tables"
summary: "A table item with cells that people type in, rows and columns they add and remove, and cells agents fill."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Tables

**Feature:** 0000248-tables
**Source:** US-004
**Priority:** must-have

## User Story

As a participant, I place a table and type in its cells, so that the team lays out facts in a grid.

## Functional Requirements
- **Table** in the rail places a 3 by 3 table at the press.
- A double click or a double tap on a cell opens its editor. Tab writes it and opens the next cell.
- The toolbar adds or removes a row or a column at the chosen cell. Each action is one undo step.
- The rules of ADR-0254 hold. Search reads every cell.

## Acceptance Criteria
- [ ] AC-1: type
  - Given a new table
  - When a person double-clicks the first cell and types "Who"
  - Then a second page shows "Who" in that cell
- [ ] AC-2: grow
  - Given a 3 by 3 table with the second cell chosen
  - When the person presses **Add column**
  - Then the table holds 4 columns with the new one after the second
- [ ] AC-3: limits
  - Given a table of 20 columns
  - When a client writes a 21st
  - Then the update check refuses it

## Dependencies
- ADR-0254

## Input Validation

- [ ] Input source: the cell editor, the item routes, and `set_table_cells`
- [ ] Allowed character pattern: text with line breaks, no other control character
- [ ] maximum length: 500 code points a cell, 20,000 a table, 50 rows, 20 columns
- [ ] Failure behaviour: the update check and the routes refuse a bad table with the rule it breaks
- [ ] Logging policy: no log holds cell text
