---
title: "Requirement: REQ-001 - Visible agent name"
summary: "An agent name needs at least one visible character."
status: "active"
version: "0.18.9"
---
# Requirement: REQ-001 - Visible agent name

**Feature:** 0000070-blank-agent-name
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, a name with no visible character gets refused, so each panel shows a name I chose.

## Functional Requirements
- Component: sync-server (ADR-0086).
- `checkInput` refuses a name with no visible character.
- These do not count as visible: whitespace, separators, format characters, combining marks, and U+115F, U+1160, U+2800, U+3164, and U+FFA0.
- The route answers 400 `invalid-body`, as for any other refused name.

## Acceptance Criteria
- [ ] AC-1: The store refuses a blank name
  - Given a canvas with no tokens
  - When the store issues a token named three spaces, U+200B, U+3000, or U+3164
  - Then each issue fails with `invalid-input`
  - And names with one visible character in Latin, CJK, Arabic, or emoji still issue
- [ ] AC-2: The route answers 400
  - Given the owner of a canvas
  - When they post a token named U+200B and a space
  - Then the route answers 400 `invalid-body` and lists no token

## Dependencies
- None

## Input Validation

- [ ] Input source: `POST /api/v1/canvases/{canvasId}/agent-tokens`, the `name` field
- [ ] Allowed character pattern: no control character, and at least one visible character
- [ ] maximum length: unchanged, 64 code points
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: unchanged
