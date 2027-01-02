---
title: "Requirement: REQ-001 - One item model"
summary: "Items live in one checked Yjs root that syncs, undoes, and locks."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - One item model

**Feature:** 0000233-board-items-model
**Source:** US-005
**Priority:** must-have

## User Story

As a participant, I undo and lock items, so that items behave like the rest of the board.

## Functional Requirements
- `board-model` defines the `items` root, the item types, and the field rules of ADR-0240.
- `addItem`, `updateItem`, `deleteItems`, and `listItems` are the only writers and the reader.
- The sync server checks each changed item and the cap of 20,000.
- The page undo tracks the items root. A locked item takes no move, edit, or erase on the page.

## Acceptance Criteria
- [ ] AC-1: the server refuses a bad item
  - Given a loaded canvas
  - When a client writes an item with an unknown type, a foreign field, or 1,001 points
  - Then the update check names the rule and the live document stays unchanged
- [ ] AC-2: items sync
  - Given two pages on one canvas
  - When one page adds an item of each type
  - Then the other page lists the same items
- [ ] AC-3: undo and lock
  - Given a person who adds a shape and locks another
  - When they press Undo and then try to move the locked shape
  - Then the new shape goes, and the locked shape stays in place

## Dependencies
- ADR-0020, ADR-0203, ADR-0210, ADR-0240

## Input Validation

- [ ] Input source: Yjs updates, the canvas file, and snapshots
- [ ] Allowed character pattern: UUID keys, the fixed type, shape, tool, and colour names
- [ ] maximum length: 2,000 code points of text, 2,000 numbers of points
- [ ] Failure behaviour: the update check refuses the update, and the file import throws a named error
- [ ] Logging policy: the refusal rule only, never the content
