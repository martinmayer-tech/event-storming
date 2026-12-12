---
title: "Requirement: REQ-001 - Renewal result"
summary: "The token source tells a refused grant apart from a provider that did not answer."
status: "active"
version: "0.16.3"
---
# Requirement: REQ-001 - Renewal result

**Feature:** 0000058-mcp-feed-renewal-retry
**Source:** US-002
**Priority:** must-have

## User Story

As an agent whose refresh token the provider refused, I see `401 access-lost` at once, so I know to sign in again.

## Functional Requirements
- Component: agent-mcp.
- `TokenSource` gains `renewResult()`. It resolves `renewed`, `refused`, or `unreachable` (ADR-0074).
- `refused` means the token endpoint answered with status 400 or 401.
- Any other failure resolves `unreachable`: a fetch that throws, a timeout, a failed discovery, or another status.
- `renew()` keeps its boolean, true only for `renewed`. Parallel calls share one request.
- The `token-renewal-failed` log line gains `refused`, true or false.

## Acceptance Criteria
- [ ] AC-1: A refused grant reads refused
  - Given a refreshing source
  - When the token endpoint answers 400 `invalid_grant`
  - Then `renewResult()` resolves `refused`
- [ ] AC-2: A provider that did not answer reads unreachable
  - Given a refreshing source
  - When the fetch throws, or the endpoint answers 503
  - Then `renewResult()` resolves `unreachable`
  - And a later success resolves `renewed`

## Dependencies
- None

## Input Validation

- [ ] Input source: the token endpoint answer
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the log names the status and `refused`, never the body
- [ ] Logging policy: no token or body in any log line
