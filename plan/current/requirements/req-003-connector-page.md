---
title: "Requirement: REQ-003 - Connectors on the page"
summary: "A connector tool joins any two items, and a toolbar sets the style, the arrowheads, and the label."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Connectors on the page

**Feature:** 0000237-connector-styles
**Source:** US-002
**Priority:** must-have

## User Story

As a participant, I pick a connector's arrowheads and write a label on it, so that the line says what it means.

## Functional Requirements
- The Draw group gains a **Connector** tool. A drag from one sticky or item to another writes one connector in the chosen style, as one undo step.
- A press on a connector selects it. A toolbar offers the three styles, four arrowhead choices, a label field, and Delete.
- The Connect button for two stickies stays, and its connector stays straight.
- One finger draws a connector on a phone. Two fingers still pan and zoom.

## Acceptance Criteria
- [ ] AC-1: drag to connect
  - Given the connector tool on
  - When a person drags from a shape to a plain sticky
  - Then one connector joins them, and a second page draws it
- [ ] AC-2: style and label
  - Given a selected connector
  - When a person picks elbow, picks both heads, and types a label
  - Then the connector draws as an elbow with two heads and the label
- [ ] AC-3: delete and undo
  - Given a selected connector
  - When a person presses Delete and then Undo
  - Then the connector goes and comes back

## Dependencies
- ADR-0189, ADR-0236, ADR-0242, ADR-0243

## Input Validation

- [ ] Input source: pointer presses and the label field
- [ ] Allowed character pattern: label text with no control character
- [ ] maximum length: 120 code points, which the field enforces
- [ ] Failure behaviour: a label the model refuses leaves the connector as it was
- [ ] Logging policy: the refusal rule only
