---
title: "Requirement: REQ-001 - Connectors between any items"
summary: "A checked connector joins any two stickies or items and holds a style, an arrow, and a label."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Connectors between any items

**Feature:** 0000237-connector-styles
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, I join any two items with a straight, elbow, or curved connector, so that I draw a flow.

## Functional Requirements
- A connector may hold `style`, `arrow`, and `label` as ADR-0243 sets out.
- `addConnector` takes a sticky or an item at each end. `updateConnector` changes the style, the arrow, or the label.
- `deleteItems` deletes the connectors of each deleted item in the same transaction.
- The update check, the canvas file reader, and snapshots check the new fields.

## Acceptance Criteria
- [ ] AC-1: the server refuses a bad connector
  - Given a loaded canvas
  - When a client writes a connector with style `zigzag` or a label of 121 code points
  - Then the update check names the rule and the live document stays unchanged
- [ ] AC-2: any two items join
  - Given a canvas with a shape and a sticky
  - When a writer adds a connector from the shape to the sticky with style `elbow` and label `sends`
  - Then `listConnectors` returns it with both fields
- [ ] AC-3: old connectors read as before
  - Given a connector with only `from`, `to`, and `createdAt`
  - When a reader lists it
  - Then it reads as a straight connector with a head at the end

## Dependencies
- ADR-0190, ADR-0240, ADR-0243

## Input Validation

- [ ] Input source: Yjs updates, REST and MCP bodies, the canvas file, and snapshots
- [ ] Allowed character pattern: UUID ends, the fixed style and arrow names, label text with no control character
- [ ] maximum length: 120 code points of label
- [ ] Failure behaviour: the update check refuses the update, and the parsers throw a named error
- [ ] Logging policy: the refusal rule only, never the label
