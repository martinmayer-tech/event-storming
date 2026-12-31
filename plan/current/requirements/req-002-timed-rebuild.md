---
title: "Requirement: REQ-002 - Rebuild within a time target"
summary: "rebuild.sh brings a new server back from the settings file and the newest backup, and CI times it."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Rebuild within a time target

**Feature:** 0000226-sre-safe-ops
**Source:** US-002
**Priority:** must-have

## User Story

As the operator, I want a lost server rebuilt from its settings and newest backup within 60 minutes, so that people edit again soon.

## Functional Requirements
- `deploy/server/rebuild.sh [backup]` takes the newest complete backup in the backup folder, or the one named.
- It refuses to run while the databases hold data, so it never replaces a live server.
- It creates the folders that the settings name, builds the images, and drills the backup when it has no passed drill record.
- It restores both databases before Keycloak first starts, then starts every service.
- It checks the version answer, the public addresses, and the number of canvases against the drill record.
- It prints the seconds it took. The guide sets 60 minutes for the whole rebuild and 20 for the script.

## Acceptance Criteria
- [ ] AC-1: a new server comes back
  - Given a server with only the settings file and backup files
  - When the operator runs `rebuild.sh`
  - Then the app answers through the proxy with every canvas and person of the backup
- [ ] AC-2: CI times the rebuild
  - Given the rehearsal stack with its images and volumes removed
  - When the rehearsal runs `rebuild.sh`
  - Then it finishes within 20 minutes and prints the time
- [ ] AC-3: a live server stays as it is
  - Given a server whose canvas database holds canvases
  - When the operator runs `rebuild.sh`
  - Then it ends with 2 and changes nothing

## Dependencies
- ADR-0165, ADR-0167, ADR-0214, ADR-0227

## Input Validation

- [ ] Input source: one optional backup name
- [ ] Allowed character pattern: `[0-9]{8}T[0-9]{6}Z`
- [ ] maximum length: 16
- [ ] Failure behaviour: exit 2 with the reason
- [ ] Logging policy: no setting reaches the output
