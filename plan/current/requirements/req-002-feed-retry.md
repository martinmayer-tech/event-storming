---
title: "Requirement: REQ-002 - Feed retry"
summary: "The change feed retries on its backoff when the provider did not answer a renewal."
status: "active"
version: "0.16.3"
---
# Requirement: REQ-002 - Feed retry

**Feature:** 0000058-mcp-feed-renewal-retry
**Source:** US-001
**Priority:** must-have

## User Story

As an agent on a canvas, I keep my change feed through a short identity provider outage. I never restart the MCP process for a blip.

## Functional Requirements
- Component: agent-mcp.
- After a 4401 close or a 401 refusal, the feed asks `renewResult()` (ADR-0074).
- For `unreachable`, the feed waits on its reconnect backoff, then connects again. The next refusal renews again.
- For `refused`, the feed ends access as before.
- A second refusal after a `renewed` result with no good open still ends access, so renewal never loops.

## Acceptance Criteria
- [ ] AC-1: An unreachable provider keeps the feed
  - Given a feed whose renewal resolves `unreachable`
  - When a 4401 close arrives
  - Then `get_changes` does not report access lost
  - And the feed connects again after its backoff and renews again
- [ ] AC-2: A refused grant still ends access
  - Given a feed whose renewal resolves `refused`
  - When a 4401 close arrives
  - Then every later read fails with `401 access-lost`

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the stream close code and upgrade status
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: retry on backoff, or end access for a refused grant
- [ ] Logging policy: unchanged
