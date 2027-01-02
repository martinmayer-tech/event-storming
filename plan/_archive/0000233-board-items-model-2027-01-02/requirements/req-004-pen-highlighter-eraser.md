---
title: "Requirement: REQ-004 - A pen, a highlighter, and an eraser"
summary: "People draw with a pen or a highlighter and erase strokes, with a finger, a stylus, or a mouse, while two fingers still pan."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - A pen, a highlighter, and an eraser

**Feature:** 0000235-pen-highlighter-eraser
**Source:** US-002
**Priority:** must-have

## User Story

As a participant, I draw with a pen or a highlighter and rub strokes out, so that I annotate the board by hand.

## Functional Requirements
- The Pen and Highlighter tools draw a stroke in the chosen colour from press to lift.
- The Eraser deletes each unlocked stroke its path touches, as one undo step.
- A second finger ends a stroke in progress, writes nothing, and pans and zooms.
- The tools stay on until the person picks Select or presses Escape.

## Acceptance Criteria
- [ ] AC-1: draw
  - Given an editor with the Pen tool
  - When they drag across the board with a mouse
  - Then one stroke shows along the path, and a second page shows it
- [ ] AC-2: erase
  - Given two strokes on the board
  - When the person drags the Eraser across one
  - Then that stroke goes and the other stays, and Undo brings it back
- [ ] AC-3: two fingers still pan
  - Given a phone with the Pen tool on
  - When two fingers drag across the board
  - Then the view pans and no stroke lands

## Dependencies
- ADR-0236, ADR-0242

## Input Validation

- [ ] Input source: pointer events
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: 1,000 points per stroke after simplification
- [ ] Failure behaviour: a longer stroke keeps every nth point to fit
- [ ] Logging policy: none
