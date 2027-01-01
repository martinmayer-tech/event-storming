---
title: "Requirement: REQ-002 - Username check"
summary: "`GET /api/v1/team/me/username-availability?name=` answers `available` and `reason` (`format` or `taken`), only to a person in set-up, at most 30 times a minute each."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Username check

**Feature:** 0000229-invite-username
**Source:** US-002
**Priority:** must-have

## User Story

As an invited person, I pick a unique username with a live tick or cross, so that the name is mine.

## Functional Requirements
- `GET /api/v1/team/me/username-availability?name=` answers `available` and `reason` (`format` or `taken`), only to a person in set-up, at most 30 times a minute each.
- The person's own current username counts as available.
- The page shows a tick or a cross with text that a screen reader reads, and a polite live region announces each answer.
- **Finish set-up** stays disabled while the name breaks the rule or someone holds it.
- `PUT /api/v1/team/me/setup` answers 409 `username-taken` when Keycloak refuses the name, and the page shows the cross again.

## Acceptance Criteria
- [ ] AC-1: tick and cross
  - Given a person in set-up types a username
  - When the check answers
  - Then a tick with "Available" or a cross with "Taken" or the rule shows, and the button follows it
- [ ] AC-2: a race
  - Given someone takes the name after the check
  - When the person submits
  - Then the server answers 409 `username-taken`, and the form asks again
- [ ] AC-3: accessible
  - Given the set-up page with a tick and with a cross
  - When axe runs
  - Then it finds no violation, and each mark has text

## Dependencies
- ADR-0233, ADR-0234

## Input Validation

- [ ] Input source: the `name` query parameter
- [ ] Allowed character pattern: the username rule of ADR-0234
- [ ] maximum length: 64 characters
- [ ] Failure behaviour: 400 or 409 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address or a name
