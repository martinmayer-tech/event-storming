---
title: "Requirement: REQ-001 - Production rehearsal"
summary: "One command proves the production stack on one machine."
status: "active"
version: "0.24.99"
---
# Requirement: REQ-001 - Production rehearsal

**Feature:** 0000147-production-rehearsal
**Source:** US-001
**Priority:** must-have

## User Story

As a person who deploys the app, I want a full rehearsal of the production stack, so that I find faults before my users do.

## Functional Requirements
- `pnpm rehearse` starts the production stack, tests it with two browsers, and removes it.
- coturn relays between two of its own relay addresses.
- coturn refuses every other private address.

## Acceptance Criteria
- [ ] AC-1: the production stack works over TLS
  - Given the production Compose files behind a TLS proxy
  - When two people sign in and one of them adds a sticky
  - Then the other one sees it, and the page sends its security headers
- [ ] AC-2: voice works through the relay alone
  - Given two browsers that may use no direct route
  - When both join voice
  - Then each one receives audio through coturn over TLS
- [ ] AC-3: private addresses stay closed
  - Given the new coturn settings
  - When a client asks for another private address
  - Then coturn still refuses it

## Dependencies
- ADR-0046, ADR-0136, ADR-0152, ADR-0153

## Input Validation

- [ ] Input source: none
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: none
- [ ] Logging policy: test report
