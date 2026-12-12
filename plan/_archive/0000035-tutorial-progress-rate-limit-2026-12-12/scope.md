---
title: "Scope - Tutorial progress rate limit"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.18.0"
---
# Scope - Tutorial progress rate limit

**Feature:** 0000035-tutorial-progress-rate-limit
**Version:** 0.18.0

## In Scope

- The sliding-window limiter and the 429 answer on `PUT /tutorial-progress` (REQ-001, ADR-0049).
- The 429 response in `docs/openapi.yaml`.
- The browser retry after a 429 (REQ-002).

## Out of Scope

- Limits on other routes.
- A limiter shared across several server processes.

## Deferred

- None.
