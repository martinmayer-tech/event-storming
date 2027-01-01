---
title: "Requirement: REQ-004 - Delivery status and resend"
summary: "The Share panel says whether the email went out and sends it again on request."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-004 - Delivery status and resend

**Feature:** 0000228-board-invite-email
**Source:** US-004
**Priority:** must-have

## User Story

As an inviter, I see whether the email went out and can send it again, so that I know the person heard.

## Functional Requirements
- `PUT /invites/{email}` answers with `delivery`. `POST /invites/{email}/email` runs delivery again for a pending invite.
- With no sync server mailer, `mail` reads `off`. A refusal from SMTP or Keycloak reads `failed`. The invite row stays in both.
- The Share panel says each outcome in plain words and names who can create an account when the inviter can't.
- Each pending invite has **Send email again** for the owner and editors.
- Owners and Admins choose **Board guest** or **Team member** for an address with no account. Others see no choice.

## Acceptance Criteria
- [ ] AC-1: mail off
  - Given a server with no mailer
  - When an owner invites a verified person
  - Then the row stays and the panel says the server sends no email
- [ ] AC-2: mail fails
  - Given a mail server that refuses
  - When an owner invites a person
  - Then the row stays, `mail` reads `failed`, and the panel says the email did not go out
- [ ] AC-3: send again
  - Given a pending invite
  - When the owner chooses **Send email again**
  - Then the email goes out and the panel says so

## Dependencies
- ADR-0232

## Input Validation

- [ ] Input source: the invite path and JSON body, and the team PATCH body
- [ ] Allowed character pattern: the email pattern of ADR-0099, and the fixed values of `role` and `account`
- [ ] maximum length: 254 code points for an email, 64 KiB for a body
- [ ] Failure behaviour: 400 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address
