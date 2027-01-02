---
title: "Requirement: REQ-006 - Search, tags, and mind maps for agents"
summary: "REST routes and MCP tools search the board, list and set tags, add topics, and draw a picture of chosen items."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-006 - Search, tags, and mind maps for agents

**Feature:** 0000243-board-search
**Source:** US-006
**Priority:** must-have

## User Story

As an agent, I search the board, set tags, build a mind map, and see chosen items, so that I help as a person does.

## Functional Requirements
- `GET /search` takes `q`, an optional `tag`, and an optional `limit`, and returns the matches of ADR-0249.
- `GET /tags` returns each tag with its count.
- The sticky and item routes take `tags`. The item routes take the `topic` type with `parent` and `side`.
- The image route's `stickies` area takes item ids too.
- MCP adds `search_board` and `list_tags`. The sticky and item tools take the new fields.

## Acceptance Criteria
- [ ] AC-1: search route
  - Given a board with a sticky "Payment taken"
  - When an agent calls `search_board` with "payment"
  - Then it gets one match with the sticky id and its box
- [ ] AC-2: tags
  - Given an agent that sets tags ["risk"] on an item
  - When it calls `list_tags`
  - Then it gets risk with count 1
- [ ] AC-3: topics
  - Given a root topic
  - When an agent adds a topic with that parent
  - Then the response holds the laid-out place

## Dependencies
- ADR-0248, ADR-0249, ADR-0250

## Input Validation

- [ ] Input source: REST bodies and queries, MCP tool arguments
- [ ] Allowed character pattern: as REQ-003, REQ-004, and REQ-005
- [ ] maximum length: 200 characters a query, 500 matches a page
- [ ] Failure behaviour: 400 with the broken rule
- [ ] Logging policy: no log holds the query
