---
title: "Scope - Chat store pruning"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.2"
---
# Scope - Chat store pruning

**Feature:** 0000040-chat-store-pruning
**Version:** 0.18.2

## In Scope

- The store sweep, the shared send limiter, and the sequence floor (REQ-001, ADR-0054).

## Out of Scope

- A timer that sweeps an idle server.
- A change to the caps of 200 messages, 24 h, or 10 sends in 10 s.
- The voice roster and presence, which have their own cleanup.

## Deferred

- None.
