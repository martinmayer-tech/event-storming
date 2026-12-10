---
title: "Requirement: REQ-003 - Technology notes"
summary: "Each sticky holds one optional technology note of at most 500 characters, edited in the form, marked on the canvas, and kept in canvas file version 2."
status: "active"
version: "0.10.0"
---
# Requirement: REQ-003 - Technology notes

**Feature:** 0000010-pain-points-tech-notes
**Source:** US-003
**Priority:** must-have

## User Story

As a collaborator, I attach a technology note to a sticky, so that the map records the technology behind it.

## Functional Requirements
- Components: board-model for the field and the file format. sync-server for the schema check. canvas-web for the form and the marker.
- board-model exports `MAX_STICKY_NOTE_LENGTH`, set to 500.
- `Sticky`, `StickyInput`, and `StickyPatch` gain an optional `note` string.
  - `addSticky` stores a non-empty note on the sticky `Y.Map` under the key `note`. An empty note stores no key.
  - `updateSticky` with a non-empty note sets the key. A `note` of "" deletes the key.
  - `listStickies` and the sticky readers return `note` only when the key holds a non-empty string.
- `STICKY_FIELDS` gains `note`. `checkStickyValue` refuses a `note` that is not a string or exceeds 500 characters.
  - sync-server refuses such an update, as for any other schema failure (ADR-0020).
- The canvas file moves to version 2. `CANVAS_FORMAT_VERSION` holds 2.
  - Export writes version 2, the canvas `phase`, and `note` on each sticky that holds one.
  - `parseCanvasJson` accepts versions 1 and 2. It refuses any other version with the existing "unsupported format or version" reason.
  - It refuses a note over 500 characters or a `phase` outside `PHASES`, with a `CanvasJsonError`.
  - Import adds each absent sticky with its note, as today. It sets the canvas phase when the file names one.
- canvas-web adds a `textarea` with the label "Technology note" to the sticky edit form, with `maxLength` 500.
  - Saving the form with an empty field clears the note.
- A sticky with a note shows a marker on the canvas: a small "T" tag in its top-right corner.
  - The marker shows at every zoom level where the kind label shows.
  - The sticky's accessible list item adds "Technology note: " and the note.
  - canvas-web renders the note as text, never as HTML.
- A viewer cannot change a note, in the browser or through Yjs.
- Test: Vitest unit tests in board-model and canvas-web. Vitest integration tests in sync-server through `createSyncServer`.

## Acceptance Criteria
- [ ] AC-1: A person adds and clears a note
  - Given an editor with a domain event "Order placed" open in the edit form
  - When the editor types "Runs on Kafka" in "Technology note" and saves
  - Then every browser shows a "T" marker on the sticky
  - And its list item reads "Order placed", then "Technology note: Runs on Kafka"
  - And when the editor empties the field and saves, the `note` key leaves the sticky map and the marker goes
- [ ] AC-2: The server checks the note
  - Given a running sync server and an editor connection
  - When the editor writes a note of 501 characters, or a note of type number, to a sticky map
  - Then the server refuses each update, and the sticky keeps its note before it
  - And a note of 500 characters passes, and a note `<b>x</b>` renders as the literal text
- [ ] AC-3: Notes and the phase survive a canvas file
  - Given a canvas in phase `process-modelling` with 2 stickies, one with the note "Runs on Kafka"
  - When a person exports the canvas and imports the file into a new canvas
  - Then the file reads version 2, and the new canvas holds both stickies, the note, and the phase
  - And a version 1 file from 0.9.0 imports with no note and leaves the phase "Big Picture"
  - And a version 3 file gets "unsupported format or version"

## Dependencies
- REQ-001: `PHASES` and `setPhase`, which the file import uses
- ADR-0003: the sticky fields, which gain `note`
- ADR-0020: the server schema check
- ADR-0024: phases and technology notes

## Input Validation

- [ ] Input source: the `note` key of a sticky map, from browsers, Yjs agents, the REST routes, and canvas files
- [ ] Allowed character pattern: any characters. canvas-web renders notes as text, never as HTML.
- [ ] maximum length: 500 characters. The schema check and the file parser refuse a longer note. They never cut it.
- [ ] Failure behaviour: the server refuses the update, and the file import fails with a `CanvasJsonError`
- [ ] Logging policy: logs name the canvas and the schema reason. They never show the note or a token.
