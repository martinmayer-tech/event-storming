---
title: "Requirement: REQ-004 - Full name tooltip"
summary: "The top-bar avatar tooltip shows the full name beside the username."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Full name tooltip

**Feature:** 0000232-one-name-per-person
**Source:** US-004
**Priority:** must-have

## User Story

As a person on a board, I want the avatar tooltip to show the first and last name. Then I can tell who a username is.

## Functional Requirements

- The server builds `fullName` from the verified `given_name` and `family_name` claims, trimmed, at most 64 code points.
- A full name with `@` or with no letter never goes out.
- The avatar tooltip reads `username (First Last)` when the page knows a full name, and the username alone otherwise.

## Acceptance Criteria

- [ ] AC-1: Full name
  - Given a person with verified given and family names
  - When another person points at their avatar
  - Then the tooltip reads the username and the full name in brackets
- [ ] AC-2: No full name
  - Given a person with no name claims
  - When another person points at their avatar
  - Then the tooltip reads the username alone
- [ ] AC-3: Unsafe name
  - Given a given name that holds `@`
  - When the server builds the full name
  - Then no full name goes out

## Dependencies

- none
