---
title: "Requirement: REQ-001 - DNS records"
summary: "The guides give one A record and five CNAME records."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - DNS records

**Feature:** 0000227-dns-cname-guide
**Source:** US-001
**Priority:** must-have

## User Story

As the person who runs the server, I want the guides to give the real DNS records, so that a rebuild stays small.

## Functional Requirements

- The setup step gives one `A` record with a 300-second TTL and five `CNAME` records.
- The rebuild step changes only the `A` record.

## Acceptance Criteria

- [ ] AC-1: Setup
  - Given the server guide
  - When a person reads step 2
  - Then it asks for one `A` record and five `CNAME` records, and no `AAAA` record
- [ ] AC-2: Rebuild
  - Given the server guide
  - When a person reads the rebuild steps
  - Then they point the domain's `A` record at the new address
- [ ] AC-3: No stale claim
  - Given the repository outside `plan/_archive/`
  - When a search looks for six `A` records or six TTL changes in the server guide and the report
  - Then it finds none

## Dependencies

- none
