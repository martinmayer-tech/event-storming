---
title: "Requirement: REQ-003 - Mind maps with auto-layout"
summary: "Topic items form a tree that grows with Tab and Enter and lays itself out after each change."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Mind maps with auto-layout

**Feature:** 0000242-mind-map
**Source:** US-003
**Priority:** must-have

## User Story

As a participant, I grow a mind map from a central topic with a key press per branch, so that ideas branch out fast.

## Functional Requirements
- The **Mind map** tool places a central topic and opens its text.
- With one topic selected, Tab adds a child and Enter adds a sibling. The toolbar offers **Add child** and **Add sibling** for touch.
- board-model lays the whole map out after each add, text edit, or delete, in the same transaction.
- A drag of any topic moves the whole map. Deleting a topic deletes its branch.
- Curved branches join each topic to its parent on the page and in the board image.

## Acceptance Criteria
- [ ] AC-1: grow with keys
  - Given a selected central topic
  - When a person presses Tab, Tab, and Enter
  - Then the map holds a child, a grandchild, and a second grandchild, laid out with no overlap
- [ ] AC-2: layout on edit
  - Given a map with two children
  - When one child's text grows to three lines
  - Then its sibling moves so that the two do not overlap
- [ ] AC-3: refusal
  - Given a client that writes a topic with a parent that is not a UUID
  - When the update reaches the sync server
  - Then the server refuses it and the board stays as it was

## Dependencies
- ADR-0240, ADR-0248

## Input Validation

- [ ] Input source: topic text, parent, and side from people and agents
- [ ] Allowed character pattern: item text rules, a UUID parent, left or right side
- [ ] maximum length: 2000 code points of text
- [ ] Failure behaviour: a bad field refuses the whole write
- [ ] Logging policy: the update check logs the refusal reason
