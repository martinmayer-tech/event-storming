---
title: "Requirement: REQ-001 - History catch-up after a failed load"
summary: "A catch-up after a failed first load clears the alert and shows Load older."
status: "active"
version: "0.24.34"
---
# Requirement: REQ-001 - History catch-up after a failed load

**Feature:** 0000131-history-catch-up-after-failure
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I open History during a network fault, so that the panel recovers once the link returns.

## Functional Requirements
- Component: canvas-web (ADR-0146).
- When a reconnect catch-up succeeds, the panel state becomes ready, in both the gap-closed and the reset paths.

## Acceptance Criteria
- [ ] AC-1: Recover after a failed load
  - Given the first history load fails, and the panel shows "History is unavailable"
  - When the link returns to connected and the catch-up returns rows with a cursor
  - Then the alert is gone
  - And Load older shows

## Dependencies
- ADR-0070, ADR-0095

## Input Validation

- [ ] Input source: history pages from the API
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed catch-up keeps the current state
- [ ] Logging policy: unchanged
