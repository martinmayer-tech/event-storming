---
title: "Requirement: REQ-005 - A text paste turns lines into stickies"
summary: "Pasting two or more lines places one plain sticky per line in a near-square grid at the view centre, as one undo step, on desktop and through the Paste field."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - A text paste turns lines into stickies

**Feature:** 0000249-paste-lines-to-stickies
**Source:** US-005
**Priority:** must-have

## User Story

As a participant, I paste a list of notes, so that each note becomes a sticky ready to cluster.

## Functional Requirements
- A paste on the board follows the order of ADR-0255: files, then one address, then lines.
- Each non-empty line, trimmed and without a leading bullet or number, becomes one plain sticky.
- The grid takes `ceil(sqrt(n))` columns at the view centre. The paste is one undo step, and the stickies end up selected.
- **Paste** in the rail opens a field for phones with the same rule.

## Acceptance Criteria
- [ ] AC-1: grid
  - Given the clipboard "Alpha", "Beta", "Gamma", and "Delta" on four lines
  - When a person pastes on the board
  - Then four stickies land in two rows of two
- [ ] AC-2: undo
  - Given that paste
  - When the person presses Ctrl or Cmd with Z
  - Then all four stickies go
- [ ] AC-3: phone
  - Given a phone viewport
  - When the person types two lines into the Paste field and adds them
  - Then two stickies land

## Dependencies
- ADR-0255

## Input Validation

- [ ] Input source: the clipboard, the Paste field, and the line route
- [ ] Allowed character pattern: any text. Control characters other than line breaks go
- [ ] maximum length: 200 lines of at most 2,000 code points
- [ ] Failure behaviour: the page leaves out lines past 200, and the route refuses more with 400
- [ ] Logging policy: no log holds the text
