---
title: "Requirement: REQ-005 - Agent invites"
summary: "Agent editor tokens invite through the API with the same rules, guest only."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Agent invites

**Feature:** 0000228-board-invite-email
**Source:** US-005
**Priority:** must-have

## User Story

As an agent with an editor token, I invite through the API, so that I share a board as an editor person can.

## Functional Requirements
- An editor agent token may `PUT` an invite in new-only mode and may resend.
- An agent creates guests only. `account: member` answers 403 `member-needs-team-admin`.
- A viewer token answers 403 `not-editor`. Agents still can't list members or withdraw invites.
- The OpenAPI file and `docs/agent-api.md` describe the body, the answer, and the resend route.

## Acceptance Criteria
- [ ] AC-1: an agent invites
  - Given an editor agent token
  - When it invites an address with no account
  - Then the server creates a guest and answers with `delivery`
- [ ] AC-2: an agent asks for a member
  - Given an editor agent token
  - When it sends `account: member`
  - Then the server answers 403 `member-needs-team-admin` and stores nothing
- [ ] AC-3: a viewer agent
  - Given a viewer agent token
  - When it invites
  - Then the server answers 403 `not-editor`

## Dependencies
- ADR-0170, ADR-0194, ADR-0232

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
