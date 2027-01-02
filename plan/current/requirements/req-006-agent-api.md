---
title: "Requirement: REQ-006 - Rich content for agents"
summary: "REST routes and MCP tools upload files, add link cards, fill tables, and turn lines into stickies, and the item tools take the new types and formatted text."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-006 - Rich content for agents

**Feature:** 0000245-rich-text
**Source:** US-006
**Priority:** must-have

## User Story

As an agent, I do what people do with rich content through the MCP server and the API.

## Functional Requirements
- REST: `POST /files`, `GET /files/{fileId}`, `POST /links`, and `POST /items/lines`. The item routes take the four new types and `cellEdits`.
- MCP: `upload_file` takes base64 data of up to 10 MB and places an image or a file item. `add_link`, `set_table_cells`, and `add_stickies_from_text` are new. `add_item` and `update_item` take the new types.
- The tool descriptions name the Markdown subset for text.
- Search finds link titles, table cells, and file names.

## Acceptance Criteria
- [ ] AC-1: upload
  - Given an agent with a write token
  - When it calls `upload_file` with a small PNG at 100, 100
  - Then the board holds an image item with that file
- [ ] AC-2: table
  - Given a table item
  - When the agent calls `set_table_cells` with two edits
  - Then both cells change and the rest stay
- [ ] AC-3: lines
  - Given the text "a", "b", and "c" on three lines
  - When the agent calls `add_stickies_from_text`
  - Then three plain stickies land in one write

## Dependencies
- ADR-0251, ADR-0252, ADR-0253, ADR-0254, ADR-0255

## Input Validation

- [ ] Input source: MCP tool input and REST bodies
- [ ] Allowed character pattern: as each route sets out
- [ ] maximum length: 10 MB a file, 2,048 characters an address, 200 lines
- [ ] Failure behaviour: the route answers 400, 413, or 415 with a reason, and the tool passes it on
- [ ] Logging policy: no log holds content, addresses, or file names
