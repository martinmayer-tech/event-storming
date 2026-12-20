---
title: "Requirement: REQ-001 - Files for an OVHcloud server"
summary: "A person gets a safe OVHcloud server from code."
status: "active"
version: "0.24.103"
---
# Requirement: REQ-001 - Files for an OVHcloud server

**Feature:** 0000151-ovhcloud-server
**Source:** US-001
**Priority:** must-have

## User Story

As a person who runs the app, I want a safe OVHcloud server from code, so that I pay less and miss no step.

## Functional Requirements
- Terraform describes the order and the DNS records.
- `prepare.sh` installs Docker, refuses passwords, and sets the firewall.
- `prepare.sh` refuses to run as root, without a key, or with a wide range.

## Acceptance Criteria
- [ ] AC-1: the order is the right one
  - Given the Terraform files
  - When a person plans them
  - Then they order a 4 GB server in the UK by the month
- [ ] AC-2: the server takes keys only
  - Given a new Ubuntu server with an SSH key
  - When a person runs `prepare.sh`
  - Then passwords fail, the key works, and the firewall opens SSH only
- [ ] AC-3: nobody gets locked out
  - Given a person with no SSH key on the server
  - When they run `prepare.sh`
  - Then it stops before it changes anything

## Dependencies
- ADR-0165

## Input Validation

- [ ] Input source: the variables of Terraform and one argument of the script
- [ ] Allowed character pattern: a pattern for each value
- [ ] maximum length: none
- [ ] Failure behaviour: an error, and no change
- [ ] Logging policy: none
