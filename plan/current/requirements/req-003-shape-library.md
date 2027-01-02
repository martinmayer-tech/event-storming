---
title: "Requirement: REQ-003 - A shape library with text inside"
summary: "People place eight shapes in twelve colours and type text inside each."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - A shape library with text inside

**Feature:** 0000234-shape-library
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, I place shapes from a library and type text inside them, so that I sketch a flow or a diagram.

## Functional Requirements
- The rail's **Shape** tool opens the library of ADR-0241 and the palette.
- A tap or click on the board places the chosen shape there and opens its text.
- A selected shape moves by drag, resizes by its corner handle, and changes colour or shape from the toolbar.
- A double click or double tap opens its text in place.

## Acceptance Criteria
- [ ] AC-1: place and type
  - Given an editor with the Shape tool and the diamond chosen
  - When they click the board and type "Approve?"
  - Then a diamond with that text shows, and a second page shows it too
- [ ] AC-2: restyle
  - Given a selected rectangle
  - When the person picks green and then the circle
  - Then the item draws as a green circle
- [ ] AC-3: phone
  - Given a phone viewport
  - When the person taps the Shape tool and then the board
  - Then a shape lands at the tap

## Dependencies
- ADR-0241

## Input Validation

- [ ] Input source: the toolbar, the text editor, and pointer events
- [ ] Allowed character pattern: any text without control characters other than line breaks
- [ ] maximum length: 2,000 code points
- [ ] Failure behaviour: the editor stops at the limit
- [ ] Logging policy: none
