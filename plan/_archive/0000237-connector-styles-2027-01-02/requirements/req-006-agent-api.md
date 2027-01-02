---
title: "Requirement: REQ-006 - Connectors and layout for agents"
summary: "REST routes and MCP tools add, change, and list styled connectors, and lay out stickies and items."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-006 - Connectors and layout for agents

**Feature:** 0000237-connector-styles
**Source:** US-006
**Priority:** must-have

## User Story

As an agent, I make and change connectors and lay out a set of items through the MCP server and the API.

## Functional Requirements
- `POST /connectors` takes optional `style`, `arrow`, and `label`, and ends that name stickies or items.
- `PATCH /connectors/{connectorId}` changes the style, the arrow, or the label.
- `POST /layout` takes 2 to 500 ids and an action, and writes every move in one transaction.
- MCP `add_connector` takes the new fields. `update_connector` and `layout_items` are new tools.

## Acceptance Criteria
- [ ] AC-1: an agent styles a connector
  - Given a canvas with two shapes
  - When an agent adds a curved connector with label `then` and patches it to elbow
  - Then the list returns an elbow connector with that label
- [ ] AC-2: an agent lays out
  - Given three stickies and two items
  - When an agent calls `layout_items` with `align-top`
  - Then all five share one top, in one transaction
- [ ] AC-3: bad input
  - Given any canvas
  - When an agent sends an unknown action or style
  - Then the route answers 400 with the rule and writes nothing

## Dependencies
- ADR-0020, ADR-0243, ADR-0246

## Input Validation

- [ ] Input source: REST bodies and MCP tool arguments
- [ ] Allowed character pattern: UUID ids, the fixed style, arrow, and action names, label text with no control character
- [ ] maximum length: 500 ids, 120 code points of label
- [ ] Failure behaviour: 400 with the rule, nothing written
- [ ] Logging policy: the refusal rule only
