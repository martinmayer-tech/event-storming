---
title: "Scope - Far sticky export"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.21"
---
# Scope - Far sticky export

**Feature:** 0000066-far-sticky-export
**Version:** 0.24.21

## In Scope

- The coordinate clamp in `exportCanvas` (REQ-001, ADR-0082).
- The `openapi.yaml` text for the canvas file.
- Its tests and docs.

## Out of Scope

- Moving a stored far sticky, which would change stored data.
- Case-duplicate keys from imports before ADR-0077. No current write path can create them.

## Deferred

- None.
