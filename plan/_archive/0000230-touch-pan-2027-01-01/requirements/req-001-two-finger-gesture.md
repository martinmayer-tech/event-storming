---
title: "Requirement: REQ-001 - Two-finger gesture"
summary: "Two touch pointers pan the board by their midpoint and zoom about it, and cancel what the first finger started."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Two-finger gesture

**Feature:** 0000230-touch-pan
**Source:** US-001
**Priority:** must-have

## User Story

As a person on a phone, I want two fingers to move and zoom the board, so that I reach any part.

## Functional Requirements

- With two touch pointers down, the board pans by the move of their midpoint.
- It zooms by the change in their distance, about the midpoint, within `MIN_SCALE` and `MAX_SCALE`.
- The second finger cancels a marquee, a sticky or frame drag, or a lane or frame resize that the first finger started. The selection returns to what it was, and nothing moves.
- Each step uses `setView` with `defer` (ADR-0186).

## Acceptance Criteria

- [ ] AC-1: Pan and zoom
  - Given two fingers on the board
  - When they move apart and along together
  - Then the view zooms about their midpoint and follows it, and the zoom stays within its limits
- [ ] AC-2: The first finger's marquee
  - Given an editor with one finger on empty board
  - When a second finger lands and both move
  - Then no marquee shows and the selection stays as it was
- [ ] AC-3: The first finger's drag
  - Given an editor with one finger on a sticky
  - When a second finger lands and both move
  - Then the sticky stays where it was, the board records no move, and the selection stays as it was

## Dependencies

- none
