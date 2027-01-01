---
title: "Requirement: REQ-002 - Invite a new address"
summary: "An invite to an address with no account creates a guest or member and sends the set-password email that ends on the board."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Invite a new address

**Feature:** 0000228-board-invite-email
**Source:** US-002
**Priority:** must-have

## User Story

As a board owner, I invite an address with no account, so that the person gets an account and a board link.

## Functional Requirements
- The server stores the invite row before it looks up the address.
- With no account, an Owner or Admin creates a guest or a member from the body's `account`, guest by default.
- A Member creates a guest. A `member` request from a Member answers 403 `member-needs-team-admin`.
- A guest creates no account. The answer holds `account: none` and `reason: guest-inviter`.
- Keycloak sends the set-password email with the actions to confirm the address, give a name, and choose a password. `redirect_uri` is the board.

## Acceptance Criteria
- [ ] AC-1: an Admin creates a member
  - Given an Admin who owns a board and an address with no account
  - When they invite it with `account: member`
  - Then the server creates a member, Keycloak sends the set-password email to the board, and `delivery` reads `created`, `member`, `sent`
- [ ] AC-2: a Member creates a guest
  - Given a Member who owns a board
  - When they invite an address with no account
  - Then the server creates a guest and `delivery.team` reads `guest`
- [ ] AC-3: a guest creates no account
  - Given a guest who edits a board
  - When they invite an address with no account
  - Then the invite row stays, no account exists, and `delivery` reads `none` with `guest-inviter`

## Dependencies
- ADR-0169, ADR-0173, ADR-0231, ADR-0232

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
