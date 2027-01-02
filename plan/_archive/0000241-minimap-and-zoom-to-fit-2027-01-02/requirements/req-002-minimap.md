---
title: "Requirement: REQ-002 - Minimap"
summary: "A minimap draws the whole board and the view box, and a click or drag on it moves the view."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Minimap

**Feature:** 0000241-minimap-and-zoom-to-fit
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, I see a minimap of the board with my view on it, so that I know where I am.

## Functional Requirements
- The minimap draws every sticky and item in its colour, every frame as an outline, and the view box.
- A press or a drag on it centres the view on that point at the current zoom.
- **Minimap** in the zoom control shows or hides it. The page keeps the choice per browser. Below 640 pixels it starts hidden.
- The content redraws at most four times a second. A pan redraws only the view box.

## Acceptance Criteria
- [ ] AC-1: map shows the board
  - Given a board with stickies and a shape
  - When the minimap shows
  - Then it draws a box for each and a view box
- [ ] AC-2: press to jump
  - Given the minimap
  - When a person presses its bottom-right corner
  - Then the view centres on the matching board point
- [ ] AC-3: phone start
  - Given a 390 pixel wide screen and no saved choice
  - When the board opens
  - Then the minimap hides and the toggle shows it

## Dependencies
- ADR-0247

## Input Validation

- [ ] Input source: pointer positions on the minimap
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a press outside the board box clamps to its edge
- [ ] Logging policy: none
