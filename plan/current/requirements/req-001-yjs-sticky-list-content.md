---
title: "Requirement: REQ-001 - Yjs sticky list content"
summary: "The update check refuses a sticky map that holds live list content."
status: "active"
version: "0.16.9"
---
# Requirement: REQ-001 - Yjs sticky list content

**Feature:** 0000113-yjs-sticky-list-content
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, I trust that no writer hides data inside a sticky past the sticky limits.

## Functional Requirements
- Component: board-model (ADR-0129). The sync server update check calls it.
- `checkStickyValue` refuses a sticky map whose list part holds a live item, with the rule `sticky holds list content`.
- A sticky written through `Y.Map.set` still passes.

## Acceptance Criteria
- [ ] AC-1: Sticky list content refused
  - Given a loaded canvas on the sync server
  - When an update adds a `ContentString`, `ContentAny`, or `ContentBinary` item with no key to a sticky map
  - Then the check refuses it with `sticky holds list content`
  - And the live document stays unchanged

## Dependencies
- None

## Input Validation

- [ ] Input source: Yjs updates over REST and WebSocket
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: no list content in a sticky map
- [ ] Failure behaviour: the update check refuses the update with `invalid-update`
- [ ] Logging policy: `update-refused` with the rule, never the payload
