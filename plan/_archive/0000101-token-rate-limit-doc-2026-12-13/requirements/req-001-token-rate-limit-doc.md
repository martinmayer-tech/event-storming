---
title: "Requirement: REQ-001 - Token rate limit doc"
summary: "The agent guide and README state the chat rate limit per agent token."
status: "active"
version: "0.24.4"
---
# Requirement: REQ-001 - Token rate limit doc

**Feature:** 0000101-token-rate-limit-doc
**Source:** US-001
**Priority:** must-have

## User Story

As an agent author, I read the real rate limit on agent tokens, so my agent handles 429.

## Functional Requirements
- Component: e2e (ADR-0117).
- `docs/agent-api.md` and `README.md` state that chat allows 10 messages per 10 s per token, and that no other route limits a token.
- A repo guard reads the limit and window from `src/sync-server/src/chat.ts` and checks both docs.

## Acceptance Criteria
- [ ] AC-1: Limit stated
  - Given `chat.ts` allows 10 messages per 10,000 ms
  - When the repo guard reads the agent guide and README
  - Then each states "10 messages per 10 s"
  - And neither says the server sets no rate limit per token

## Dependencies
- None

## Input Validation

- [ ] Input source: repo files
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the guard fails and names the doc
- [ ] Logging policy: none
