---
title: "Requirement: REQ-001 - Web display name code points"
summary: "The user menu cuts a name at 64 code points."
status: "active"
version: "0.24.30"
---
# Requirement: REQ-001 - Web display name code points

**Feature:** 0000097-web-display-name-code-points
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in person, I see my whole name in the user menu, as others see it in presence.

## Functional Requirements
- Component: canvas-web (ADR-0113).
- `displayName` cuts the `preferred_username` at 64 code points, as the server's `personName` does.

## Acceptance Criteria
- [ ] AC-1: Code point cut
  - Given a username of 40 emoji, or "a" plus 70 emoji
  - When the session loads
  - Then the user menu shows all 40 emoji, or "a" plus 63 emoji
  - And the menu text holds no lone surrogate

## Dependencies
- None

## Input Validation

- [ ] Input source: the `preferred_username` claim
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 64 code points
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: unchanged
