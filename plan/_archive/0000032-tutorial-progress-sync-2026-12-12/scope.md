---
title: "Scope - Tutorial progress on the sync server"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.23.0"
---
# Scope - Tutorial progress on the sync server

**Feature:** 0000032-tutorial-progress-sync
**Version:** 0.23.0

## In Scope

- Migration 005, the memory and Postgres stores, and the two routes (REQ-002, ADR-0045).
- The client, the pull at page start, and the ordered push (REQ-001).
- The browser fallback on any server failure (REQ-003).
- A Playwright test with a second browser context.

## Out of Scope

- Live push of progress between open browsers (story map gap).
- Deleting a server record from the app (story map gap).

## Deferred

- None.
