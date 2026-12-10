---
title: "Scope: Board Model"
summary: "What the board model covers in this feature."
status: "active"
version: "0.7.0"
---
# Scope - Board Model

**Component:** board-model

## In Scope

- The `stickies` map schema and the `Sticky` type.
- `addSticky` with text and coordinate checks.
- `listStickies` with a deterministic order.
- The canvas JSON format, with export, parse, and merge import (ADR-0012).
- The documented Yjs merge rules, and a seeded convergence test over 100 fixed seeds (ADR-0018).
- The shared schema check for a changed sticky, and the REST body parsers (ADR-0020).

## Out of Scope

- Sticky types, edit, move, and delete (roadmap row 2).
- Network transport and rendering.
- Reading or saving a file. `canvas-web` does both.
- Running the schema check on the network. `sync-server` runs it in its hooks and routes.

## Deferred

- A reader for format version 2, when a later feature changes the format.
