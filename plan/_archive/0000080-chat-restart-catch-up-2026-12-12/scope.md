---
title: "Scope - Chat restart catch-up"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.35"
---
# Scope - Chat restart catch-up

**Feature:** 0000080-chat-restart-catch-up
**Version:** 0.24.35

## In Scope

- The Chat catch-up request (REQ-001, ADR-0096).
- Its tests and docs.

## Out of Scope

- A server run id on chat messages.
- REST and MCP readers that pass `after` across a restart. The agent guide states that a restart clears chat.

## Deferred

- None.
