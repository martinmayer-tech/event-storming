---
title: "Requirement: REQ-001 - Supported coturn release and relay limits"
summary: "coturn 4.19.2 runs with a full peer blocklist and relay quotas."
status: "active"
version: "0.24.89"
---
# Requirement: REQ-001 - Supported coturn release and relay limits

**Feature:** 0000137-coturn-upgrade
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I want a supported voice relay with limits, so that nobody can use it to reach my network or block others.

## Functional Requirements
- Component: both Compose files and e2e (ADR-0153).
- Both files and the reload service run `coturn/coturn:4.19.2`.
- The production command blocks every special-purpose IPv4 and IPv6 range that the IANA registries mark as not globally reachable.
- One person holds at most 12 relays, and the server at most 40.

## Acceptance Criteria
- [ ] AC-1: Supported release
  - Given both Compose files
  - When coturn starts
  - Then it runs 4.19.2 and logs no unknown or deprecated option
  - And TLS, the relay, and the certificate reload work
- [ ] AC-2: Blocked peers
  - Given the production arguments
  - When a person asks for a relay to a private or special-purpose address
  - Then coturn answers 403
  - And a relay to a public address works
- [ ] AC-3: Relay quotas
  - Given a person who holds 12 relays
  - When that person asks for another
  - Then coturn answers 486

## Dependencies
- ADR-0046, ADR-0057, ADR-0136

## Input Validation

- [ ] Input source: TURN requests from signed-in people
- [ ] Allowed character pattern: peer addresses outside the blocked ranges
- [ ] maximum length: 12 relays for each person and 40 in all
- [ ] Failure behaviour: coturn answers 403 or 486
- [ ] Logging policy: coturn logs the peer address and the range
