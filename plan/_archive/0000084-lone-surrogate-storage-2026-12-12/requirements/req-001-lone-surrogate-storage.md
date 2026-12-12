---
title: "Requirement: REQ-001 - Lone surrogate storage"
summary: "Tutorial progress and agent token names refuse a lone surrogate with 400."
status: "active"
version: "0.18.14"
---
# Requirement: REQ-001 - Lone surrogate storage

**Feature:** 0000084-lone-surrogate-storage
**Source:** US-001, US-002
**Priority:** must-have

## User Story

As a client, I get 400 `invalid-body` for progress or a token name with a lone surrogate, never 500 or an altered name.

## Functional Requirements
- Component: sync-server (ADR-0100).
- `unstorable` counts a string or key with a lone surrogate as bad, as it does U+0000 (ADR-0081).
- The token name check refuses a lone surrogate (ADR-0086).

## Acceptance Criteria
- [ ] AC-1: Progress
  - Given a canvas member
  - When it saves progress with a lone surrogate in a string or key
  - Then the server answers 400 `invalid-body` and stores nothing
  - But a paired surrogate, as in an emoji, still saves
- [ ] AC-2: Token name
  - Given a canvas owner
  - When it issues a token named `bot\ud800` on either store
  - Then the store refuses it with `invalid-input`, and the route answers 400 `invalid-body`

## Dependencies
- None

## Input Validation

- [ ] Input source: the progress body and the token create body
- [ ] Allowed character pattern: well-formed UTF-16 only
- [ ] maximum length: unchanged
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: unchanged
