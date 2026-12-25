---
title: "Requirement: REQ-001 - Team mail and server set-up"
summary: "Keycloak sends the set-up email, and one script turns on the team features on a server."
status: "active"
version: "0.25.0"
---
# Requirement: REQ-001 - Team mail and server set-up

**Feature:** 0000156-team-mail
**Source:** US-001, US-002
**Priority:** must-have

## User Story

As an Owner, I want a new person to get the set-up email. Then they can sign in without a password from me.

## Functional Requirements
- The local stack runs Mailpit, and the test realm sends mail to it.
- `setup.sh` writes a team client secret and empty SMTP settings.
- The server realm holds the team roles and the team client. The sync server reaches Keycloak inside Docker.
- `team-setup.sh` adds what a server realm lacks, sets SMTP, and makes a named person an Owner. It runs again safely.

## Acceptance Criteria
- [ ] AC-1: a new person gets mail locally
  - Given the local stack
  - When an Owner adds a person
  - Then Mailpit holds an email to that person with a link to set a password
- [ ] AC-2: a new server has the team features
  - Given the settings from `setup.sh`
  - When Compose merges the server files
  - Then Keycloak and the sync server get the same client secret, and the sync server reaches Keycloak inside Docker
- [ ] AC-3: an existing server gets the team features
  - Given a server and a person in its realm
  - When `team-setup.sh` runs with that person's user name
  - Then the person is an Owner and opens the team page
- [ ] AC-4: the server sends mail
  - Given SMTP settings in `deploy/server/.env`
  - When `team-setup.sh` runs and an Owner adds a person
  - Then the mail server receives the set-up email

## Dependencies
- ADR-0172

## Input Validation

- [ ] Input source: the user name argument and the settings file
- [ ] Allowed character pattern: a user name of lower-case letters, digits, dots, hyphens, and underscores. An SMTP host of letters, digits, dots, and hyphens
- [ ] maximum length: user name 64
- [ ] Failure behaviour: exit 2 with a message, and no change
- [ ] Logging policy: the script never prints a secret
