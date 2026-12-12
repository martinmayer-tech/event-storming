---
title: "Requirement: REQ-001 - NUL history excerpt"
summary: "History records a sticky whose text holds U+0000, with U+FFFD in its excerpt."
status: "active"
version: "0.18.6"
---
# Requirement: REQ-001 - NUL history excerpt

**Feature:** 0000065-nul-text-refused
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, I see history for a sticky even when its text holds a NUL character.

## Functional Requirements
- Component: sync-server (ADR-0081).
- `excerptOf` swaps each U+0000 for U+FFFD after the 80 code point cut.
- The sticky text in the document stays as it was.

## Acceptance Criteria
- [ ] AC-1: The excerpt holds no NUL
  - Given a sticky text "a", U+0000, "b"
  - When the server takes its excerpt
  - Then the excerpt reads "a", U+FFFD, "b"
  - And it still holds at most 80 code points
- [ ] AC-2: The store keeps the entry
  - Given the PostgreSQL history store
  - When an entry with that excerpt appends
  - Then the store returns the entry with its excerpt

## Dependencies
- None

## Input Validation

- [ ] Input source: sticky text from the page, REST, MCP, and canvas files
- [ ] Allowed character pattern: any text that the sticky check allows
- [ ] maximum length: 80 code points in the excerpt
- [ ] Failure behaviour: none. The swap always succeeds.
- [ ] Logging policy: unchanged
