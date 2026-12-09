---
title: "Requirement: REQ-003 - Edit, move, and delete"
summary: "The edit form, the drag on the canvas, and the delete button of the canvas page."
status: "active"
version: "0.2.0"
---
# Requirement: REQ-003 - Edit, move, and delete

**Feature:** 0000002-eventstorming-stickies
**Source:** US-003
**Priority:** must-have

## User Story

As a collaborator, I edit, drag, and delete stickies, so that the map changes as the discussion goes.

## Functional Requirements
- Each item in the "Stickies" list holds an "Edit" button and a "Delete" button.
- "Edit" opens a form labelled "Edit sticky" with the fields "Text", "Kind", "X", and "Y". The fields start with the values of the sticky.
- "Save" calls `updateSticky` with the changed fields and closes the form. "Cancel" closes the form and writes nothing.
- The form keeps "Save" disabled while "X" or "Y" holds no finite number.
- The form closes when another client deletes its sticky.
- "Delete" calls `deleteSticky` for the sticky of its item.
- A drag on the PixiJS canvas moves the drawn sticky at once. On pointer up it writes the end position once through `updateSticky`. A drag whose sticky no longer exists writes nothing.

## Acceptance Criteria
- [ ] AC-1: Edit text, kind, and position
  - Given a canvas with the "Domain event" sticky "Order placed" at (40, 40)
  - When the collaborator presses "Edit", sets Text to "Order shipped", Kind to "Policy", X to 300, and Y to 200, and presses "Save"
  - Then the "Stickies" list shows "Policy" with "Order shipped"
  - And the document holds the sticky at (300, 200)
- [ ] AC-2: A drag writes once
  - Given the sticky "Order placed" at (40, 40)
  - When a drag moves it through three points and ends at (300, 200)
  - Then the document records one update
  - And the sticky sits at (300, 200)
- [ ] AC-3: Delete removes the sticky
  - Given a canvas with the stickies "Order placed" and "Payment taken"
  - When the collaborator presses "Delete" on "Order placed"
  - Then the "Stickies" list shows only "Payment taken"
  - And the document holds one sticky

## Dependencies
- REQ-001, REQ-002

## Input Validation

- [ ] Input source: the "Text", "Kind", "X", and "Y" fields of the edit form
- [ ] Allowed character pattern: Text takes any Unicode. Kind takes one of the eight ids. X and Y take finite numbers.
- [ ] maximum length: 500 characters of text. The field caps input at this limit.
- [ ] Failure behaviour: keep "Save" disabled. `updateSticky` throws a `RangeError` for any value that slips past the form.
- [ ] Logging policy: raw value not logged
