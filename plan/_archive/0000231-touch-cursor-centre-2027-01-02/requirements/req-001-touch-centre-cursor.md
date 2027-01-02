---
title: "Requirement: REQ-001 - Touch centre cursor"
summary: "A touch-only device shares the board point at the centre of its visible canvas as its cursor."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Touch centre cursor

**Feature:** 0000231-touch-cursor-centre
**Source:** US-001
**Priority:** must-have

## User Story

As a person on a phone, I want others to see my cursor at the centre of my view. Then they know where I look.

## Functional Requirements

- A device is touch-only when `(any-pointer: fine)` does not match and `(pointer: coarse)` does.
- Its cursor is the board point at the centre of the canvas rectangle cut by `window.visualViewport`.
- It goes out when the scene starts, after each view change, and on each visual viewport resize.

## Acceptance Criteria

- [ ] AC-1: Centre on start
  - Given a touch-only device
  - When the board opens
  - Then the cursor the page shares is the board point at the centre of its view
- [ ] AC-2: Centre after a pan
  - Given a touch-only device
  - When two fingers pan the board
  - Then the shared cursor moves to the new centre, and never to a finger
- [ ] AC-3: The keyboard
  - Given a visual viewport smaller than the canvas
  - When the page finds the centre
  - Then it is the centre of the part of the canvas that shows

## Dependencies

- none
