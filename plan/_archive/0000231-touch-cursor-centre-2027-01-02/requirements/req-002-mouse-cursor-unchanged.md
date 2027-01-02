---
title: "Requirement: REQ-002 - Mouse cursor unchanged"
summary: "Mouse and pen keep their cursor. A touch never moves or clears it."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Mouse cursor unchanged

**Feature:** 0000231-touch-cursor-centre
**Source:** US-002
**Priority:** must-have

## User Story

As a person with a mouse or a pen, I want my cursor to work as before. That holds on a laptop with a touch screen too.

## Functional Requirements

- A pointer of type `touch` never moves or clears the cursor.
- A mouse or pen move shares its point, and `pointerleave` clears it, as before.

## Acceptance Criteria

- [ ] AC-1: Mouse
  - Given a device with a mouse
  - When the mouse moves over the board
  - Then the shared cursor follows it
- [ ] AC-2: Touch on a hybrid device
  - Given a device with a mouse and a touch screen
  - When a finger moves and lifts
  - Then the shared cursor neither moves nor clears

## Dependencies

- none
