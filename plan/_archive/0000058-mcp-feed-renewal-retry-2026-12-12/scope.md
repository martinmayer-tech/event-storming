---
title: "Scope - MCP change feed renewal retry"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.16.3"
---
# Scope - MCP change feed renewal retry

**Feature:** 0000058-mcp-feed-renewal-retry
**Version:** 0.16.3

## In Scope

- `renewResult` in `src/agent-mcp/src/tokenSource.ts` (REQ-001, ADR-0074).
- The renewal handling in `src/agent-mcp/src/changeFeed.ts` (REQ-002, ADR-0074).
- Their tests and the agent-mcp docs.

## Out of Scope

- The API client. A failed tool call returns its error, and the agent can call the tool again.

## Deferred

- None.
