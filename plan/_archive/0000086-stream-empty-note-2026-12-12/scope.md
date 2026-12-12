---
title: "Scope - Stream empty note"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.41"
---
# Scope - Stream empty note

**Feature:** 0000086-stream-empty-note
**Version:** 0.24.41

## In Scope

- The `sticky.added` sticky shape (REQ-001, ADR-0102).
- Its test, and the docs that state it.

## Out of Scope

- Refusing an empty note in the Yjs update check. It would close older writers that send one.

## Deferred

- None.
