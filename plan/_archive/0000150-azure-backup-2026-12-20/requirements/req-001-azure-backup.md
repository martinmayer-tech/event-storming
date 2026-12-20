---
title: "Requirement: REQ-001 - Encrypted backups in Azure Storage"
summary: "Each backup reaches Azure encrypted, and silence alerts a person."
status: "active"
version: "0.24.102"
---
# Requirement: REQ-001 - Encrypted backups in Azure Storage

**Feature:** 0000150-azure-backup
**Source:** US-001
**Priority:** must-have

## User Story

As a person who runs the app, I want encrypted backups in Azure, so that I can lose the server and keep the canvases.

## Functional Requirements
- The server encrypts each backup before it leaves, and refuses to copy without a valid public key.
- A copy counts only after its checksum matches.
- Terraform describes the account, the container, the rules, and the roles.
- The server calls the monitor only when the app answers and a recent backup is complete.

## Acceptance Criteria
- [ ] AC-1: a copy arrives encrypted and brings the app back
  - Given a new backup, the Azure settings, and the secret key
  - When the server copies it, and a person fetches and restores it
  - Then both databases hold their data again
  - And a wrong checksum or a missing public key stops the copy
- [ ] AC-2: Azure protects the copies
  - Given the Terraform files
  - When a person plans them
  - Then every version stays for 30 days, shared keys are off, and the server has one role on one container
- [ ] AC-3: silence means trouble
  - Given a monitor address
  - When the app stops, or no complete backup is under 26 hours old
  - Then the server does not call the monitor

## Dependencies
- ADR-0165

## Input Validation

- [ ] Input source: the OFFSITE and HEARTBEAT settings
- [ ] Allowed character pattern: a pattern for the public key, the account, and the container
- [ ] maximum length: none
- [ ] Failure behaviour: an error in the log, no copy, and no call
- [ ] Logging policy: file names and error texts, never a key
