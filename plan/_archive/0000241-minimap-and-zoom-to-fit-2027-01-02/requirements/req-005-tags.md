---
title: "Requirement: REQ-005 - Tags on items"
summary: "Stickies and items hold up to 10 tags, the page edits them, and a tag filter dims the rest of the board."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Tags on items

**Feature:** 0000244-tags
**Source:** US-005
**Priority:** must-have

## User Story

As a participant, I tag stickies and items and filter the board by a tag, so that I sort a busy board.

## Functional Requirements
- A sticky or an item holds `tags`, at most 10 names of 1 to 32 code points. Names are unique without regard to case.
- **Tags** in the sticky menu and the item toolbar opens the tag editor. It suggests the tags the board holds.
- Each tag draws as a small chip under its sticky or item, in a colour from its name.
- The Find panel lists the board's tags with counts. Choosing one dims every sticky and item without it.

## Acceptance Criteria
- [ ] AC-1: tag and filter
  - Given two stickies and a shape
  - When a person tags one sticky and the shape "risk" and picks the "risk" filter
  - Then the other sticky dims and the two tagged ones stay bright
- [ ] AC-2: cap
  - Given a client that writes 11 tags on a sticky
  - When the update reaches the sync server
  - Then the server refuses it
- [ ] AC-3: case
  - Given a sticky tagged "Risk"
  - When a person adds "risk"
  - Then the sticky keeps one tag

## Dependencies
- ADR-0250

## Input Validation

- [ ] Input source: the tag editor, the REST routes, and the MCP tools
- [ ] Allowed character pattern: no control characters and no comma
- [ ] maximum length: 32 code points a tag, 10 tags an entry
- [ ] Failure behaviour: a bad tag refuses the whole write
- [ ] Logging policy: the update check logs the refusal reason
