---
title: "Requirement: REQ-001 - MCP short token renewal"
summary: "The MCP token source renews a short token at half its lifetime, not on every call."
status: "active"
version: "0.16.16"
---
# Requirement: REQ-001 - MCP short token renewal

**Feature:** 0000127-mcp-short-token-renewal
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I use a provider with short tokens, so that calls skip needless renewals.

## Functional Requirements
- Component: agent-mcp (ADR-0141).
- The token source records the lifetime of each token it holds.
- It renews when the time left is at most the smaller of 60 s and half the lifetime.

## Acceptance Criteria
- [ ] AC-1: Short token
  - Given a renewal that returns `expires_in: 30`
  - When the process calls `current()` five times within the next 10 s
  - Then the provider receives no further token request
  - And a call 16 s after the renewal sends one request
- [ ] AC-2: Long token
  - Given a token that lives 300 s
  - When 241 s pass
  - Then `current()` renews once, as ADR-0034 sets

## Dependencies
- ADR-0034

## Input Validation

- [ ] Input source: `expires_in` or the `exp` claim from the provider
- [ ] Allowed character pattern: a number
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a missing lifetime keeps the 60 s lead
- [ ] Logging policy: no log line holds a token
