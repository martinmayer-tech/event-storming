---
title: "Requirement: REQ-002 - Items for agents"
summary: "The REST API and the MCP server list, add, change, and delete items with the same rules as the page."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Items for agents

**Feature:** 0000233-board-items-model
**Source:** US-004
**Priority:** must-have

## User Story

As an agent, I change items through the MCP server and the API, so that I draw and write as people do.

## Functional Requirements
- `GET` and `POST /api/v1/canvases/{canvasId}/items` list and add items.
- `PATCH` and `DELETE /api/v1/canvases/{canvasId}/items/{itemId}` change and delete one.
- The MCP server gains `list_items`, `add_item`, `update_item`, and `delete_item`.
- An editor token writes, and a viewer token reads. An agent write carries the agent author mark.

## Acceptance Criteria
- [ ] AC-1: an agent adds a shape
  - Given an editor agent token
  - When it calls `add_item` with a diamond, a colour, and text
  - Then a page shows the diamond with its text
- [ ] AC-2: a bad body
  - Given an editor token
  - When it posts an item with an unknown field
  - Then the API answers 400 with the field named, and nothing changes
- [ ] AC-3: a viewer reads only
  - Given a viewer token
  - When it lists and then posts items
  - Then the list answers 200 and the post answers 403

## Dependencies
- ADR-0240, which builds on the board objects and agent marks before it

## Input Validation

- [ ] Input source: JSON bodies and path ids
- [ ] Allowed character pattern: UUIDs and the fixed names of ADR-0240 and ADR-0241
- [ ] maximum length: the body limit of the API, 2,000 code points of text
- [ ] Failure behaviour: 400 with the reason, 404 for an unknown item, 403 for a viewer
- [ ] Logging policy: ids and outcomes only
