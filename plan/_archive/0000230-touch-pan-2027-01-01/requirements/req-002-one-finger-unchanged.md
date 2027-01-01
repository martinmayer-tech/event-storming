---
title: "Requirement: REQ-002 - One finger as before"
summary: "A lone finger keeps its marquee or pan, a lift ends the gesture with no jump, and other input stays as it was."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - One finger as before

**Feature:** 0000230-touch-pan
**Source:** US-002
**Priority:** must-have

## User Story

As a person on a phone, I want one finger to work as before, so that my habits still hold.

## Functional Requirements

- A lone finger draws a marquee for an editor and pans for a viewer, as before.
- When a finger of the pair lifts, the view holds still until every finger lifts.
- Mouse, pen, wheel, trackpad pinch, and keyboard input don't change.

## Acceptance Criteria

- [ ] AC-1: One finger
  - Given an editor or a viewer
  - When one finger drags on empty board
  - Then the editor gets a marquee and the viewer a pan
- [ ] AC-2: A lift
  - Given a running two-finger gesture
  - When one finger lifts and the other moves
  - Then the view doesn't move
- [ ] AC-3: Other input
  - Given the existing pan, zoom, and selection tests
  - When they run
  - Then they pass unchanged

## Dependencies

- none
