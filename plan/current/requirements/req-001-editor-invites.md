---
title: "Requirement: REQ-001 - Editors invite people"
summary: "An editor of a board invites a new person as editor or viewer."
status: "active"
version: "0.24.105"
---
# Requirement: REQ-001 - Editors invite people

**Feature:** 0000154-editor-invites
**Source:** US-001
**Priority:** must-have

## User Story

As an editor of a board, I want to invite a person as editor or viewer, so that I can bring in the people the board needs.

## Functional Requirements
- An editor invites an email that is new to the board, as editor or viewer.
- An editor's invite never changes a member's role or an existing invite.
- Only the owner changes a role, withdraws an invite, or removes a member.
- A viewer invites nobody.

## Acceptance Criteria
- [ ] AC-1: an editor invites a new person
  - Given an editor of a board
  - When they invite an email that no member or invite holds
  - Then the board holds a pending invite with the chosen role
- [ ] AC-2: an editor changes nobody
  - Given an editor of a board
  - When they invite the email of a member or of a pending invite
  - Then the API answers 409 `already-shared` and nothing changes
- [ ] AC-3: the owner keeps control
  - Given an editor or a viewer
  - When they withdraw an invite or remove a member
  - Then the API answers 403 `not-owner`, and a viewer's invite answers 403 `not-editor`
- [ ] AC-4: the panel offers the invite to editors
  - Given an editor who opens **Share**
  - When the panel loads
  - Then it shows the invite form, and no **Remove** or **Withdraw** button

## Dependencies
- ADR-0170

## Input Validation

- [ ] Input source: the email in the path and the JSON body
- [ ] Allowed character pattern: the existing email pattern, and the role `editor` or `viewer`
- [ ] maximum length: email 254
- [ ] Failure behaviour: 400 with an error code, and no change
- [ ] Logging policy: subjects and error codes, never an email
