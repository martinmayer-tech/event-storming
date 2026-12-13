---
title: "Requirement: REQ-001 - Yjs single-value fields"
summary: "The update check refuses a map entry whose item holds more than one value."
status: "active"
version: "0.16.8"
---
# Requirement: REQ-001 - Yjs single-value fields

**Feature:** 0000111-yjs-single-value-fields
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, I trust that no writer stores hidden data in my canvas past the sticky limits.

## Functional Requirements
- Component: board-model (ADR-0127). The sync server update check calls it.
- `checkStickyValue` refuses a sticky field whose item holds more than one value.
- `checkChangedStickies` refuses a stickies map entry whose item holds more than one value.
- `checkCanvasRoot` refuses a canvas key whose item holds more than one value.
- An edit through `Y.Map.set` still passes.

## Acceptance Criteria
- [ ] AC-1: Multi-value item refused
  - Given a loaded canvas on the sync server
  - When an update sets a sticky field or `canvas.phase` to a `ContentAny` of several values or a `ContentString` of many characters
  - Then the check refuses it with a rule that names the field
  - And the live document stays unchanged

## Dependencies
- None

## Input Validation

- [ ] Input source: Yjs updates over REST and WebSocket
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: one value per map item
- [ ] Failure behaviour: the update check refuses the update with `invalid-update`
- [ ] Logging policy: `update-refused` with the rule, never the payload
