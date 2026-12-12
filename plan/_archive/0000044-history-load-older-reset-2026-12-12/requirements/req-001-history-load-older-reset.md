---
title: "Requirement: REQ-001 - History load older reset"
summary: "Each open of the History panel resets the older page load, so Load older works after a close during a load."
status: "active"
version: "0.24.2"
---
# Requirement: REQ-001 - History load older reset

**Feature:** 0000044-history-load-older-reset
**Source:** US-001
**Priority:** must-have

## User Story

As a member, I load older history after any close and reopen of the panel.

## Functional Requirements
- Component: canvas-web.
- Each open of the History panel sets `loadingOlder` to false, with the rest of its reset (ADR-0060).
- A late answer for an older page from a closed open still changes nothing.

## Acceptance Criteria
- [ ] AC-1: Load older works after a close during a load
  - Given an open History panel with a further page, and an older page load in flight
  - When the member closes the panel, the load ends, and the member opens it again
  - Then **Load older** accepts a press
  - And a press loads the next page once, with no rows from the closed open

## Dependencies
- None

## Input Validation

- [ ] Input source: the history route
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: raw value not logged
