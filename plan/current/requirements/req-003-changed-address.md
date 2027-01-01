---
title: "Requirement: REQ-003 - Changed address"
summary: "An unchanged address stays verified, and no second email goes out (ADR-0235)."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Changed address

**Feature:** 0000229-invite-username
**Source:** US-003
**Priority:** must-have

## User Story

As an invited person, I may give a different address, so that the account uses the address I read, once I prove it.

## Functional Requirements
- An unchanged address stays verified, and no second email goes out (ADR-0235).
- A changed address that another account holds answers 409 `email-unavailable`, and the page says only "This address is not available."
- The server saves a changed address unverified with the `VERIFY_EMAIL` required action, sends a link, and ends the sessions.
- The page says where the link went and that sign-in waits for it, and offers a sign-in that sends the link again.
- The board invites to the invited address become memberships of the account at set-up.

## Acceptance Criteria
- [ ] AC-1: same address
  - Given a person keeps the invited address
  - When they finish set-up
  - Then the account stays verified and Mailpit holds no second email
- [ ] AC-2: held address
  - Given a person gives an address that another account holds
  - When they finish set-up
  - Then the answer is 409 `email-unavailable` and nothing changes
- [ ] AC-3: new address
  - Given a person gives a free new address
  - When they finish set-up
  - Then the account holds it unverified with `VERIFY_EMAIL`, a link goes out, the sessions end, and the invites are memberships

## Dependencies
- ADR-0235, which keeps the account page email change of 0000166

## Input Validation

- [ ] Input source: the `email` field of the set-up body
- [ ] Allowed character pattern: the email pattern of ADR-0099
- [ ] maximum length: 254 characters
- [ ] Failure behaviour: 400 or 409 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address or a name
