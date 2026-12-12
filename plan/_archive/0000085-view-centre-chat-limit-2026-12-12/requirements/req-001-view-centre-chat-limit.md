---
title: "Requirement: REQ-001 - View centre chat limit"
summary: "Every view centre the canvas allows is a valid chat and voice point."
status: "active"
version: "0.24.29"
---
# Requirement: REQ-001 - View centre chat limit

**Feature:** 0000085-view-centre-chat-limit
**Source:** US-001
**Priority:** must-have

## User Story

As a person at any view the canvas allows, I send and read chat.

## Functional Requirements
- Component: canvas-web (ADR-0101).
- `viewCentre(view, width, height)` in `viewport.ts` returns the screen centre in canvas units, with each coordinate clamped to the chat limit.
- `StickyScene` returns that point to ChatPanel and voice.

## Acceptance Criteria
- [ ] AC-1: Far view
  - Given a view at `MIN_SCALE` with the pan at either `MAX_OFFSET` limit
  - When the scene reads its centre
  - Then each coordinate lies within the chat limit, and `isChatPoint` holds
- [ ] AC-2: Near view
  - Given a view within the chat limit
  - When the scene reads its centre
  - Then the point equals `screenToWorld` of the screen centre

## Dependencies
- None

## Input Validation

- [ ] Input source: the view and screen size
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: each coordinate at most 1e10 in absolute value
- [ ] Failure behaviour: clamp to the nearest valid point
- [ ] Logging policy: unchanged
