---
title: "Requirement: REQ-001 - Chat spec position race"
summary: "The chat and voice specs pan the far browser only after its canvas scene starts, so the far browser never counts as near."
status: "active"
version: "0.24.1"
---
# Requirement: REQ-001 - Chat spec position race

**Feature:** 0000051-chat-spec-position-race
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I trust a failed proximity spec to mean a product fault, so CI failures stay meaningful.

## Functional Requirements
- Component: e2e tests.
- `open` in `chat.spec.ts` and `voice.spec.ts` waits until **Reset view** turns on (ADR-0067).
- **Reset view** turns on only once the canvas scene runs, so each later pan key lands.
- The specs keep their checks. Carol still pans 1,200 units away.

## Acceptance Criteria
- [ ] AC-1: The far browser pans every time
  - Given a browser whose **Reset view** button has turned on
  - When the spec presses Shift+ArrowRight 6 times on the Canvas view
  - Then the view centre lies 1,200 units from the origin
- [ ] AC-2: The proximity specs pass on repeat
  - Given the chat and voice specs
  - When they run several times in a row
  - Then every run passes
  - But a pan before the scene starts still drops, as the old spec did at random

## Dependencies
- None

## Input Validation

- [ ] Input source: none. The spec drives its own browsers.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: Playwright names the failed expectation
- [ ] Logging policy: the spec logs no token
