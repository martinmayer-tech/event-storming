---
title: "Scope - MCP start timing"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.10.1"
---
# Scope - MCP start timing

**Feature:** 0000034-mcp-start-timing-flake
**Version:** 0.10.1

## In Scope

- The config check order in `src/agent-mcp/src/main.ts` (REQ-001, ADR-0048).
- A warm start before the timed starts in `src/agent-mcp/test/config.test.ts` (REQ-002).
- The agent-mcp component docs.

## Out of Scope

- A build step for `agent-mcp`. ADR-0022 keeps `tsx`.
- Any change to the 2 s limit.

## Deferred

- None.
