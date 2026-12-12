---
title: "Scope - MCP request timeout"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.16.2"
---
# Scope - MCP request timeout

**Feature:** 0000037-mcp-request-timeout
**Version:** 0.16.2

## In Scope

- A 30 s limit on each REST call of the MCP API client, and the `0 timeout` error (REQ-001, ADR-0051).

## Out of Scope

- A setting for the limit.
- Automatic retries.
- The change feed event stream, which keeps its own reconnect logic.

## Deferred

- None.
