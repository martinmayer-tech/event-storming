---
title: "Requirement: REQ-001 - MCP agent token expiry doc"
summary: "The MCP guide states that an agent token expires after its set days."
status: "active"
version: "0.24.5"
---
# Requirement: REQ-001 - MCP agent token expiry doc

**Feature:** 0000102-mcp-agent-token-expiry-doc
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I learn from the MCP guide that an agent token expires, so I plan a new one.

## Functional Requirements
- Component: e2e (ADR-0118).
- `docs/agent-mcp.md` states that an agent token expires after 90 days by default and 365 at most, and that renewal does not apply to it.
- The agent doc guard reads the defaults from `src/sync-server/src/agentTokens.ts` and checks the guide.

## Acceptance Criteria
- [ ] AC-1: Expiry stated
  - Given `agentTokens.ts` sets 90 days by default and 365 at most
  - When the guard reads the MCP guide
  - Then the guide states "90 days by default, 365 at most"
  - And it never says an agent token never expires

## Dependencies
- None

## Input Validation

- [ ] Input source: repo files
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the guard fails and names the doc
- [ ] Logging policy: none
