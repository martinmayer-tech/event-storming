---
title: "Requirement: REQ-001 - Agent name email refused"
summary: "No answer shows an agent name that holds an email address."
status: "active"
version: "0.18.26"
---
# Requirement: REQ-001 - Agent name email refused

**Feature:** 0000114-agent-name-email-refused
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas member, I never see an email address as an agent name.

## Functional Requirements
- Component: sync-server (ADR-0130).
- Token issue refuses a name that holds `@` with 400 `invalid-body`.
- The caller resolver names an agent whose stored name holds `@` as "Agent " plus the first 8 characters of the token id.

## Acceptance Criteria
- [ ] AC-1: Email name refused at issue
  - Given a canvas owner
  - When the owner issues an agent token named `alice@example.com`
  - Then the server answers 400 `invalid-body`
  - And it stores no token
- [ ] AC-2: Stored email name hidden
  - Given a stored agent token whose name holds `@`
  - When the agent calls presence or sends a chat message
  - Then the answer names the agent "Agent " plus the first 8 characters of the token id

## Dependencies
- None

## Input Validation

- [ ] Input source: the agent token create body
- [ ] Allowed character pattern: any visible character except `@`
- [ ] maximum length: 64 characters
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: no name in any log line
