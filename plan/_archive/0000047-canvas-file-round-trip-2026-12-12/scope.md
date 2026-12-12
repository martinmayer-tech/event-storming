---
title: "Scope - Canvas file round trip"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.5"
---
# Scope - Canvas file round trip

**Feature:** 0000047-canvas-file-round-trip
**Version:** 0.24.5

## In Scope

- The export link in the document and the 40 s URL lifetime (REQ-001, ADR-0063).
- The byte-aware size check before an import read (REQ-001, ADR-0063).

## Out of Scope

- Changes to the canvas file format, which stays at version 2 (ADR-0012).
- Canvases beyond the import limits of 10000 stickies or 5 MiB characters.

## Deferred

- None.
