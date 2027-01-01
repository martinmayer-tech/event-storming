---
title: "Requirement: REQ-006 - Promote a guest"
summary: "An Owner or Admin makes a guest a team member on the Team page."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-006 - Promote a guest

**Feature:** 0000228-board-invite-email
**Source:** US-006
**Priority:** must-have

## User Story

As a team Admin, I make a board guest a team member, so that they keep their account and boards.

## Functional Requirements
- `PATCH /api/v1/team/people/{id}` with `role: member` on a guest drops `board-guest`.
- The person keeps the account and every board membership.
- The sync server mails a notice when mail is on, and no set-password email goes out. The answer holds `mailSent`.

## Acceptance Criteria
- [ ] AC-1: a promotion
  - Given an Admin and a guest who belongs to a board
  - When the Admin sets the role to member
  - Then the person is a member, still belongs to the board, gets a notice email, and gets no set-password email
- [ ] AC-2: promotion with mail off
  - Given a server with no mailer
  - When an Owner promotes a guest
  - Then the role changes and `mailSent` is false
- [ ] AC-3: a Member can't promote
  - Given a Member
  - When they set a guest's role
  - Then the server answers 403 `not-allowed`

## Dependencies
- ADR-0174, ADR-0231

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
