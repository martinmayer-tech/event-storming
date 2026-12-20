---
title: "Requirement: REQ-001 - Deployment files for one server"
summary: "One server runs the whole app for remote people."
status: "active"
version: "0.24.100"
---
# Requirement: REQ-001 - Deployment files for one server

**Feature:** 0000148-server-deployment
**Source:** US-001
**Priority:** must-have

## User Story

As a person who runs sessions, I want the app on a server, so that remote people can join.

## Functional Requirements
- `setup.sh` writes the settings with new secrets and refuses bad values.
- Only the proxy and coturn have public ports, and the admin pages stay private.
- Scripts add and remove people, and save and restore both databases.

## Acceptance Criteria
- [ ] AC-1: setup makes safe settings
  - Given a new server
  - When the person runs `setup.sh`
  - Then it writes a private file with new secrets, and refuses bad values
- [ ] AC-2: the server is closed by default
  - Given the server files
  - When someone from outside looks for a way in
  - Then only the proxy and coturn answer, and the admin pages do not
- [ ] AC-3: people and data are safe
  - Given a running server
  - When the person adds a user, saves a backup, and restores it
  - Then the user signs in with a one-time password, and both databases come back

## Dependencies
- ADR-0046, ADR-0136, ADR-0152, ADR-0164

## Input Validation

- [ ] Input source: the three values of `setup.sh`
- [ ] Allowed character pattern: letters, digits, and `._%+@-`
- [ ] maximum length: none
- [ ] Failure behaviour: exit 2, and no file
- [ ] Logging policy: none
