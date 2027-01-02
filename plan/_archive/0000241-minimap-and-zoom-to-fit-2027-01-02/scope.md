---
title: "Scope - Navigation and organisation"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Navigation and organisation

**Feature:** 0000241-minimap-and-zoom-to-fit
**Version:** 0.68.0

## In Scope

- Zoom to fit the board or the selection, with Shift+1 and Shift+2 (REQ-001, ADR-0247).
- The minimap with its toggle (REQ-002, ADR-0247).
- Topic items, the mind map tool, Tab and Enter, the toolbar buttons, and the tree layout (REQ-003, ADR-0248).
- Search across the board with next, previous, and a match mark (REQ-004, ADR-0249).
- Tags on stickies and items, the tag editor, the chips, and the filter (REQ-005, ADR-0250).
- REST routes and MCP tools for search, tags, topics, and fitted pictures (REQ-006).

## Out of Scope

- A drag that moves a topic to a new parent, which the row does not ask for
- A tag rename across the board in one step. An agent renames through the holders
- Search and replace
- A minimap on a snapshot view
- Running anything on the live server, which only the human reaches

## Deferred

- Nothing deferred.
