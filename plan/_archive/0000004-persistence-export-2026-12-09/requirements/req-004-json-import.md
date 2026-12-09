---
title: "Requirement: REQ-004 - JSON import"
summary: "The button and the board-model functions that validate and merge a JSON file into a canvas."
status: "active"
version: "0.4.0"
---
# Requirement: REQ-004 - JSON import

**Skill:** [plan](../skills/ravintio-plan/SKILL.md)
**Feature:** 0000004-persistence-export
**Source:** US-004
**Priority:** must-have

## User Story

As a facilitator, I load a JSON file into a canvas, so that I restore or merge a saved map.

## Functional Requirements
- `parseCanvasJson(text: string): CanvasJson` checks the text against the validation rules below. It throws a `CanvasJsonError` with a short reason on the first failure. It never touches a document.
- `importCanvas(doc, data): { added: number, skipped: number }` merges the parsed stickies in Yjs transactions of 250 stickies, so each sync message stays under the 1 MiB server cap.
- `importCanvas` adds each sticky whose id the document lacks. It keeps the id and the `createdAt` value of the file.
- `importCanvas` skips each id that the document already holds and leaves that sticky unchanged.
- A repeat import of the same file adds 0 stickies.
- `canvas-web` shows an **Import JSON** button. A press opens a file picker that accepts `.json` and `application/json`.
- After an import, a status region with `role="status"` reads "Imported N stickies. Skipped M."
- After a failed import, an alert with `role="alert"` reads "Import failed: {reason}". The canvas does not change.
- Both **Import JSON** and **Export JSON** work from the keyboard.
- Imported stickies reach the other connected clients through the normal Yjs sync.

## Validation Rules
`parseCanvasJson` throws a `CanvasJsonError` for each of these cases.
- The text holds more than 5 MB, which means 5 * 1024 * 1024 characters.
- The text is not valid JSON.
- The `format` value is not "eventstorming-canvas", or the `version` value is not 1.
- The top-level value has an unknown shape, such as a missing field or a wrong field type.
- The file holds more than 10,000 stickies.
- Two stickies share one `id`.
- A sticky `id` is not a UUID.
- A sticky `kind` is not in `STICKY_KINDS`.
- A sticky `text` is not a string, or it holds more than 500 characters (`MAX_STICKY_TEXT_LENGTH`).
- A sticky `x` or `y` is not a finite number.
- A sticky `createdAt` is not a finite number of zero or more.

## Acceptance Criteria
- [ ] AC-1: A valid file merges and syncs
  - Given two connected clients and a canvas that holds one sticky
  - When the first client imports a valid file with two other stickies
  - Then the status region reads "Imported 2 stickies. Skipped 0."
  - And both clients show all three stickies
- [ ] AC-2: A repeat import adds nothing and keeps edits
  - Given a canvas that already imported a file, and the facilitator then edited the text of one imported sticky
  - When the facilitator imports the same file again
  - Then the status region reads "Imported 0 stickies. Skipped 2."
  - And the edited sticky keeps its new text
- [ ] AC-3: An invalid file shows an alert and changes nothing
  - Given a canvas with two stickies
  - When the facilitator imports a file that breaks a validation rule
  - Then an alert reads "Import failed: " followed by the reason
  - And the canvas still holds the same two stickies

## Dependencies
- REQ-003 defines the canvas JSON format.
- ADR-0003 sets the sticky schema.

## Input Validation

- [ ] Input source: the text of a file that the facilitator picks in the browser
- [ ] Allowed character pattern: any valid JSON that meets the validation rules above
- [ ] maximum length: 5 * 1024 * 1024 characters. The parser rejects longer text and never truncates it.
- [ ] Failure behaviour: throw `CanvasJsonError`, show the alert, and leave the document unchanged
- [ ] Logging policy: raw file content not logged
