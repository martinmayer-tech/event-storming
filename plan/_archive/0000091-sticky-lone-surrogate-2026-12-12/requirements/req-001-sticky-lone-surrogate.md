---
title: "Requirement: REQ-001 - Sticky lone surrogate"
summary: "Sticky text and note checks refuse a lone surrogate."
status: "active"
version: "0.16.5"
---
# Requirement: REQ-001 - Sticky lone surrogate

**Feature:** 0000091-sticky-lone-surrogate
**Source:** US-001
**Priority:** must-have

## User Story

As an agent, I get the sticky the canvas stores, or a refusal.

## Functional Requirements
- Component: board-model (ADR-0107).
- `parseStickyInput`, `parseStickyPatch`, and `parseCanvasJson` refuse text or a note that holds a lone surrogate.
- A surrogate pair, as in an emoji, stays valid.

## Acceptance Criteria
- [ ] AC-1: Sticky routes
  - Given a sticky body whose text or note holds a lone surrogate
  - When an agent sends it to POST or PATCH
  - Then the route answers 400 `invalid-sticky` and the canvas holds no change
- [ ] AC-2: Import
  - Given a canvas file whose sticky text holds a lone surrogate
  - When the file imports
  - Then the parser refuses it as invalid text
  - And text with an emoji still parses

## Dependencies
- None

## Input Validation

- [ ] Input source: REST bodies and canvas files
- [ ] Allowed character pattern: any well-formed UTF-16 text
- [ ] maximum length: unchanged, 500 UTF-16 code units
- [ ] Failure behaviour: 400 `invalid-sticky`, or 400 `invalid-canvas-file` for an import
- [ ] Logging policy: unchanged
