---
title: "Scope - Blank agent name"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.25"
---
# Scope - Blank agent name

**Feature:** 0000070-blank-agent-name
**Version:** 0.24.25

## In Scope

- The visible-character check in `checkInput` (REQ-001, ADR-0086).
- Its tests and docs.

## Out of Scope

- Tokens already stored with a blank name. They keep working until they expire or the owner revokes them.

## Deferred

- None.
