---
title: "Scope: Board Model"
summary: "What the board model covers in this feature."
status: "active"
version: "0.1.0"
---
# Scope - Board Model

**Component:** board-model

## In Scope

- The `stickies` map schema and the `Sticky` type.
- `addSticky` with text and coordinate checks.
- `listStickies` with a deterministic order.

## Out of Scope

- Sticky types, edit, move, and delete (roadmap row 2).
- Network transport and rendering.

## Deferred

- Schema versions and migrations, with persistence (roadmap row 4).
