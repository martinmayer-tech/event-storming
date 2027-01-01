---
title: "Requirement: REQ-005 - Realm and server guide"
summary: "Both realm files carry `editUsernameAllowed`, the `account-setup` role, and the user profile of `deploy/server/user-profile.json`, and a test keeps them equal."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Realm and server guide

**Feature:** 0000229-invite-username
**Source:** US-005
**Priority:** must-have

## User Story

As the person who runs the server, I run `team-setup.sh` once after the update, so that the live realm allows the new set-up.

## Functional Requirements
- Both realm files carry `editUsernameAllowed`, the `account-setup` role, and the user profile of `deploy/server/user-profile.json`, and a test keeps them equal.
- `team-setup.sh` adds `account-setup`, sets `editUsernameAllowed`, and applies the user profile to a live realm. It runs again safely.
- `deploy/server/README.md` names the update steps for this version.
- The Team page and `add-user.sh` check the same username rule.

## Acceptance Criteria
- [ ] AC-1: realm files
  - Given both realm files and the profile file
  - When the test reads them
  - Then each realm holds the role, the flag, and the same profile
- [ ] AC-2: live realm
  - Given a live realm from before this run
  - When `team-setup.sh` runs
  - Then the realm holds the role, the flag, and the profile, and a second run changes nothing
- [ ] AC-3: guide
  - Given the server guide
  - When a reader looks up the update to 0.63.0
  - Then it names `update.sh` and then `team-setup.sh`

## Dependencies
- ADR-0234

## Input Validation

- [ ] Input source: the `team-setup.sh` argument and the settings file
- [ ] Allowed character pattern: a lower-case username
- [ ] maximum length: 64 characters
- [ ] Failure behaviour: 400 or 409 with a named code, and nothing changes
- [ ] Logging policy: outcomes and ids only, never an address or a name
