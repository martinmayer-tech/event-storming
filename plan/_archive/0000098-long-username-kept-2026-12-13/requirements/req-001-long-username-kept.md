---
title: "Requirement: REQ-001 - Long username kept"
summary: "A username over 255 UTF-16 units still names the person, cut to 64 code points."
status: "active"
version: "0.18.21"
---
# Requirement: REQ-001 - Long username kept

**Feature:** 0000098-long-username-kept
**Source:** US-001
**Priority:** must-have

## User Story

As a person with a long username, others see my name in presence, cut to 64 code points.

## Functional Requirements
- Component: sync-server (ADR-0114).
- The token verifier keeps any non-empty `preferred_username` string. The 8,192-character token cap bounds it.
- `personName` keeps its cut to 64 code points and its `@` fallback.

## Acceptance Criteria
- [ ] AC-1: Long name kept
  - Given a token whose `preferred_username` holds 256 letters, or 128 emoji
  - When the verifier checks it
  - Then `username` holds the whole claim
  - And the presence name is its first 64 code points

## Dependencies
- None

## Input Validation

- [ ] Input source: the `preferred_username` claim of a verified token
- [ ] Allowed character pattern: any string. A claim with `@` falls back in `personName`.
- [ ] maximum length: the 8,192-character token cap
- [ ] Failure behaviour: an empty or non-string claim reads as no username
- [ ] Logging policy: unchanged. No log holds the claim.
