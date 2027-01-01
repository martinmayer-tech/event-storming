---
title: "Requirement: REQ-007 - Server guide"
summary: "The server guide says how invites create accounts and what the live server needs."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-007 - Server guide

**Feature:** 0000228-board-invite-email
**Source:** US-007
**Priority:** must-have

## User Story

As the person who runs the server, I read how invites create accounts, so that I know when to run `add-user.sh`.

## Functional Requirements
- `deploy/server/README.md` says that an invite creates a guest or member account by ADR-0231.
- It says that `team-setup.sh` adds the `board-guest` role to a live realm.
- It keeps `add-user.sh` for a server with no team features.

## Acceptance Criteria
- [ ] AC-1: the guide
  - Given the server guide
  - When a reader looks up adding people
  - Then it names invites, guests, `team-setup.sh`, and `add-user.sh`

## Dependencies
- ADR-0231, ADR-0232

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
