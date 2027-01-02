---
title: "Scope - Rich content"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Rich content

**Feature:** 0000245-rich-text
**Version:** 0.69.0

## In Scope

- The Markdown subset in item and sticky text, its drawing, the format bar, keys, and Open link (REQ-001, ADR-0251).
- Image and file items, upload by paste, drop, and button, download, and server storage with checks (REQ-002, ADR-0252).
- Link cards from a paste or the Paste field, with a guarded server fetch (REQ-003, ADR-0253).
- Table items with cell editing and row and column controls (REQ-004, ADR-0254).
- A text paste that turns lines into stickies, on desktop and through the Paste field (REQ-005, ADR-0255).
- REST routes and MCP tools for each (REQ-006).

## Out of Scope

- Headings, strikethrough, colour, and underline in text, which the row does not ask for
- Images drawn inside the board image export, which shows a framed placeholder
- PDF pages or other previews inside a file card
- Merged table cells and column widths of their own
- Deleting a stored file when its item goes, since undo and snapshots bring items back
- Running anything on the live server, which only the human reaches

## Deferred

- Nothing deferred.
