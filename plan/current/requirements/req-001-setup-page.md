---
title: "Requirement: REQ-001 - Set-up page"
summary: "An invite that creates an account asks Keycloak for `VERIFY_EMAIL` and `UPDATE_PASSWORD` only, and gives the account the realm role `account-setup` (ADR-0233)."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Set-up page

**Feature:** 0000229-invite-username
**Source:** US-001
**Priority:** must-have

## User Story

As an invited person, I see my invited address filled in on one set-up form, so that I never retype it.

## Functional Requirements
- An invite that creates an account asks Keycloak for `VERIFY_EMAIL` and `UPDATE_PASSWORD` only, and gives the account the realm role `account-setup` (ADR-0233).
- An invite to an unverified account with no first name does the same.
- canvas-web shows the set-up page before any other page while the access token holds `account-setup`.
- `GET /api/v1/account/setup` returns the address, username, and names of the signed-in person in set-up. Anyone else gets 403 `not-in-setup`.
- A successful set-up removes `account-setup`, renews the token, and opens the page the link asked for.

## Acceptance Criteria
- [ ] AC-1: the invited address shows
  - Given a person follows the invite email and sets a password
  - When the set-up page opens
  - Then its Email field holds the invited address
- [ ] AC-2: the set-up role
  - Given an invite creates an account
  - When the server asks Keycloak for the set-up email
  - Then the actions are `VERIFY_EMAIL` and `UPDATE_PASSWORD`, and the account holds `account-setup`
- [ ] AC-3: finish and open the board
  - Given a person in set-up fills the form with a free name
  - When they choose **Finish set-up**
  - Then the account loses `account-setup` and the board opens

## Dependencies
- ADR-0233, ADR-0232

## Input Validation

- [ ] Input source: the set-up JSON body
- [ ] Allowed character pattern: the username rule of ADR-0234, names without control characters, the email pattern of ADR-0099
- [ ] maximum length: 64 characters for a username or a name, 254 for an address
- [ ] Failure behaviour: 400 or 409 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address or a name
