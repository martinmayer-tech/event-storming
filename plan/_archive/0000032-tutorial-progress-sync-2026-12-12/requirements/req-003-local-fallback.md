---
title: "Requirement: REQ-003 - Local fallback"
summary: "A failed or slow server call leaves the browser copy in charge."
status: "active"
version: "0.23.0"
---
# Requirement: REQ-003 - Local fallback

**Feature:** 0000032-tutorial-progress-sync
**Source:** US-003
**Priority:** must-have

## User Story

As a learner on a failing network, I keep my progress in the browser, so that the tutorial still works.

## Functional Requirements
- Component: canvas-web.
- The pull waits at most 2 s. A timeout, a network error, or a refusal leaves the browser copy as it was.
- A failed push leaves the browser copy saved. The next save tries the server again.
- No failure reaches the page as an error.

## Acceptance Criteria
- [ ] AC-1: A slow server
  - Given a server call that never answers
  - When the pull runs with a 2 s limit
  - Then the pull ends after 2 s and the browser copy stays the same
- [ ] AC-2: A failing server
  - Given a server that answers 500 to both calls
  - When the pull runs and the panel saves
  - Then the browser copy holds the saved record and no error escapes

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: none beyond REQ-001
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the browser copy stays in charge
- [ ] Logging policy: raw value not logged
