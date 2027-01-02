---
title: "Requirement: REQ-004 - Snapping and guides"
summary: "A drag of stickies or items snaps to nearby edges and centres with a guide, and to the grid when the toggle is on."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Snapping and guides

**Feature:** 0000239-snapping-and-guides
**Source:** US-004
**Priority:** must-have

## User Story

As a participant, I see a dragged item snap to nearby edges and centres, so that things line up.

## Functional Requirements
- A drag of stickies or items snaps as ADR-0245 sets out, within 6 screen pixels.
- A guide line shows each match while the drag runs.
- **Snap to grid** in the tool rail snaps to the 24 pixel grid. The page keeps the choice per browser.
- Holding Alt or Option turns snapping off for that drag.

## Acceptance Criteria
- [ ] AC-1: edge snap
  - Given a shape at x 400 and a second shape dragged to x 403
  - When the drag ends
  - Then the second shape lands at x 400 and a guide showed during the drag
- [ ] AC-2: grid snap
  - Given Snap to grid on and no item nearby
  - When a person drops an item at x 110
  - Then it lands at x 120
- [ ] AC-3: Alt skips the snap
  - Given the case of AC-1
  - When the person holds Alt during the drag
  - Then the shape lands at x 403

## Dependencies
- ADR-0189, ADR-0242, ADR-0245

## Input Validation

- [ ] Input source: pointer positions
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no match leaves the drag as the pointer puts it
- [ ] Logging policy: none
