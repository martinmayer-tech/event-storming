---
title: "Requirement: REQ-003 - Username everywhere"
summary: "The voice icon shows the username, as the people list, chat, history, and cursors do."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Username everywhere

**Feature:** 0000232-one-name-per-person
**Source:** US-003
**Priority:** must-have

## User Story

As a person on a board, I want each person to show under their username everywhere, so that I know who is who.

## Functional Requirements

- `iconLabel` returns the username for others and for the own icon.
- A label longer than 20 code points shows its first 19 and an ellipsis. The Voice panel still lists the whole username.
- The awareness user and the self message carry `fullName` in place of `firstName`.

## Acceptance Criteria

- [ ] AC-1: Voice icon
  - Given a person whose first name and username differ
  - When they join voice
  - Then their voice icon shows their username
- [ ] AC-2: Long username
  - Given a username of 30 characters
  - When its icon draws
  - Then the label shows 19 characters and an ellipsis

## Dependencies

- none
