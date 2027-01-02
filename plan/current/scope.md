---
title: "Scope - Items and drawing"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Items and drawing

**Feature:** 0000233-board-items-model
**Version:** 0.66.0

## In Scope

- The item model, its checks, and the sync server cap (REQ-001, ADR-0240).
- REST routes and MCP tools for items (REQ-002).
- The shape library and the palette (REQ-003, ADR-0241).
- The pen, the highlighter, and the eraser (REQ-004, ADR-0242).
- Free text and plain stickies (REQ-005, ADR-0241).
- Items in the canvas file, snapshots, and the board image (REQ-006).

## Out of Scope

- Connectors between items, in bundle 3
- Rotation, grouping, and rich text, in later bundles
- Running anything on the live server, which only the human reaches

## Deferred

- Votes and reactions on plain stickies. They wait for bundle 6, which extends them to items.
