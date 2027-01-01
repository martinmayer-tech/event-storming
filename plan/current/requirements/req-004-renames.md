---
title: "Requirement: REQ-004 - Renames hold"
summary: "The realm allows username edits, with the username rule of ADR-0234 in its user profile."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Renames hold

**Feature:** 0000229-invite-username
**Source:** US-004
**Priority:** must-have

## User Story

As a team Owner, I see a renamed person's new name everywhere, so that nothing breaks or goes stale.

## Functional Requirements
- The realm allows username edits, with the username rule of ADR-0234 in its user profile.
- No username may start with `service-account-`.
- The history panel and the conversation view show the name from the board's people list by subject, with the stored name as the fallback.
- A viewer's connect refreshes a name that the people list already holds.
- canvas-web reads the username from each renewed ID token.

## Acceptance Criteria
- [ ] AC-1: history and chat
  - Given a person renames themselves after they edited and wrote
  - When a board member opens history or a conversation
  - Then the new name shows
- [ ] AC-2: viewer refresh
  - Given a renamed viewer connects to a board that names them
  - When the connection opens
  - Then the people list holds the new name
- [ ] AC-3: policy
  - Given the realm user profile
  - When someone picks `service-account-x` or `ab`
  - Then Keycloak refuses the name

## Dependencies
- ADR-0234

## Input Validation

- [ ] Input source: the username in a token or a Keycloak update
- [ ] Allowed character pattern: the username rule of ADR-0234
- [ ] maximum length: 64 characters
- [ ] Failure behaviour: 400 or 409 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address or a name
