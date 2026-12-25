---
title: "Requirement: REQ-001 - The team API"
summary: "Owners and Admins manage people in Keycloak through the sync server."
status: "active"
version: "0.24.104"
---
# Requirement: REQ-001 - The team API

**Feature:** 0000153-team-roles
**Source:** US-001, US-002
**Priority:** must-have

## User Story

As an Owner, I want to control the team, so that the right people use the app.

## Functional Requirements
- Each person has one team role: Owner, Admin, or Member.
- Owners add, update, remove, and restore anyone. Admins do so for Members only, and give no team role.
- The team keeps at least one enabled Owner. Nobody removes themselves.
- Removal disables the account, ends its sessions, and revokes its agent tokens. The inheritor owns every board the person owned.
- A new person gets an email to verify the address and set a password.

## Acceptance Criteria
- [ ] AC-1: an Owner controls the team
  - Given an Owner
  - When they add a person, change a name or a role, remove a person, or restore one
  - Then Keycloak holds the change
- [ ] AC-2: an Admin manages Members only
  - Given an Admin
  - When they change an Owner or an Admin, or give a team role
  - Then the API answers 403 and nothing changes
- [ ] AC-3: removal hands the boards over
  - Given a person who owns boards and joins others
  - When an Owner removes them with an inheritor
  - Then the inheritor owns those boards, the person leaves the others, and their account, sessions, and agent tokens stop working
- [ ] AC-4: the team keeps an Owner
  - Given one enabled Owner
  - When anyone demotes or removes them
  - Then the API answers 409 `last-owner`

## Dependencies
- ADR-0169

## Input Validation

- [ ] Input source: the JSON body and the path of each team route
- [ ] Allowed character pattern: a user name of lower-case letters, digits, dots, hyphens, and underscores. An email pattern. A UUID for a person id
- [ ] maximum length: user name 64, email 254, names 64
- [ ] Failure behaviour: 400 with an error code, and no change
- [ ] Logging policy: subjects and error codes, never an email or a secret
