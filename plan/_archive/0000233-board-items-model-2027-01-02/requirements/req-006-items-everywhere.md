---
title: "Requirement: REQ-006 - Items in the file, snapshots, and image"
summary: "The canvas file, snapshots, the board image, and the poster carry items."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-006 - Items in the file, snapshots, and image

**Feature:** 0000233-board-items-model
**Source:** US-006
**Priority:** must-have

## User Story

As a participant, I find items in the board file, image, and snapshots, so that the board keeps what I draw.

## Functional Requirements
- The canvas file stays at version 2 and gains an optional `items` list. An import skips a held id.
- A snapshot copies the items, and loading it puts them back.
- The board image and the poster draw each item in `z` order above the stickies.

## Acceptance Criteria
- [ ] AC-1: file round trip
  - Given a canvas with one item of each type
  - When it exports to the canvas file and imports into an empty canvas
  - Then the second canvas lists the same items
- [ ] AC-2: snapshot
  - Given a snapshot of a canvas with items
  - When someone deletes the items and loads the snapshot
  - Then the items come back
- [ ] AC-3: image
  - Given a canvas with a shape, a stroke, a text, and a plain sticky
  - When someone exports the board image
  - Then the SVG holds a mark for each

## Dependencies
- ADR-0203, ADR-0210, ADR-0240

## Input Validation

- [ ] Input source: the canvas file
- [ ] Allowed character pattern: the rules of ADR-0240
- [ ] maximum length: the file limit of the import
- [ ] Failure behaviour: a bad item throws a named file error, and nothing imports
- [ ] Logging policy: none
