---
title: "Requirement: REQ-001 - Board guests"
summary: "A guest opens only shared boards, creates no board, and sees no team feature."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Board guests

**Feature:** 0000228-board-invite-email
**Source:** US-001
**Priority:** must-have

## User Story

As a team Owner, I let a board guest open only the boards shared with them, so that outsiders never see the team.

## Functional Requirements
- The team role `guest` is the realm role `board-guest`. Owner and Admin win over it.
- The server refuses a guest's connection to an unknown board id with the reason `guest`, so a guest claims no board.
- A guest reaches only `GET` and `PATCH /api/v1/team/me`. Other team routes answer 403 `not-allowed`.
- A guest never inherits boards. An Admin manages and grants `member` and `guest`.
- The Team page and the user menu show **Board guest**. The home page offers no **New board** to a guest.

## Acceptance Criteria
- [ ] AC-1: a guest creates no board
  - Given a signed-in guest
  - When they open a new board id
  - Then the server refuses the connection with the reason `guest` and claims nothing
- [ ] AC-2: a guest sees no team
  - Given a signed-in guest
  - When they call `GET /api/v1/team/people`
  - Then the server answers 403 `not-allowed`
- [ ] AC-3: the role shows
  - Given an Owner on the Team page
  - When a guest is in the list
  - Then the role column reads **Board guest**

## Dependencies
- ADR-0169, ADR-0231

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
