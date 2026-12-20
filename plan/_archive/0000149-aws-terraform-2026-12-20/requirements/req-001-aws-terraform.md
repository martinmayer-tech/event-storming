---
title: "Requirement: REQ-001 - Terraform for an AWS server"
summary: "One command creates a server that suits the app."
status: "active"
version: "0.24.101"
---
# Requirement: REQ-001 - Terraform for an AWS server

**Feature:** 0000149-aws-terraform
**Source:** US-001
**Priority:** must-have

## User Story

As a person who deploys the app, I want to create the server from code, so that I get the right firewall each time.

## Functional Requirements
- Terraform describes the server, the address, the firewall, the snapshots, and the DNS records.
- The firewall opens the same ports as the app, and SSH to one small range.
- Variables refuse a private key, a URL as the domain, and SSH for everyone.

## Acceptance Criteria
- [ ] AC-1: the plan holds the right server
  - Given the Terraform files
  - When a person plans them with a domain, a key, and an address
  - Then they create a 4 GB server in London with daily snapshots
- [ ] AC-2: the firewall matches the app
  - Given the ports that the Compose files open
  - When a test compares them with the Terraform files
  - Then both lists are equal, and SSH is open to one small range
- [ ] AC-3: bad values stop early
  - Given a private key, a URL, or SSH for everyone
  - When a person plans the files
  - Then Terraform refuses and creates nothing

## Dependencies
- ADR-0165

## Input Validation

- [ ] Input source: the variables of Terraform
- [ ] Allowed character pattern: a pattern for each variable
- [ ] maximum length: none
- [ ] Failure behaviour: an error, and no change
- [ ] Logging policy: none
