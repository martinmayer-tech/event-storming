---
title: "Requirement: REQ-003 - Invite an existing person"
summary: "An invite to an address with an account emails that person."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Invite an existing person

**Feature:** 0000228-board-invite-email
**Source:** US-003
**Priority:** must-have

## User Story

As a board editor, I invite someone who has an account, so that they get an email with a link to the board.

## Functional Requirements
- A verified account gets a board-link email from the sync server mailer, to `{appUrl}/c/{canvasId}`.
- An unverified account gets the Keycloak set-password email again, which ends on the board.
- With no team directory, the mailer sends the board-link email and `account` reads `unknown`.

## Acceptance Criteria
- [ ] AC-1: a verified person gets a link
  - Given a person with a verified account
  - When an editor invites their address
  - Then the mailer sends one email to it with the board link and `delivery.mail` reads `sent`
- [ ] AC-2: an unverified person gets set-up again
  - Given an account that never confirmed its address
  - When an owner invites it
  - Then Keycloak sends the set-password email to the board and the server creates no account
- [ ] AC-3: no team directory
  - Given a server with mail and no team directory
  - When an owner invites an address
  - Then the board-link email goes out and `account` reads `unknown`

## Dependencies
- ADR-0175, ADR-0232

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
