---
title: "Requirement: REQ-001 - coturn certificate renewal"
summary: "coturn serves renewed certificate files with no restart."
status: "active"
version: "0.24.7"
---
# Requirement: REQ-001 - coturn certificate renewal

**Feature:** 0000121-coturn-certificate-renewal
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I renew the coturn certificate files, and coturn serves them with no restart.

## Functional Requirements
- Component: the production override in `deploy/coturn/`, checked by e2e (ADR-0136).
- A `coturn-cert-reload` service shares the coturn PID namespace and mounts `TURN_TLS_DIR` read-only.
- Every 60 s it hashes `cert.pem` and `key.pem`. On a change it sends `SIGUSR2` to coturn.

## Acceptance Criteria
- [ ] AC-1: Renewed certificate served
  - Given the production override running coturn with a certificate
  - When the operator replaces both files in `TURN_TLS_DIR`
  - Then within 60 s coturn serves the new certificate on 5349 with no restart
  - And the reload service runs as `nobody`, opens no port, and mounts the folder read-only

## Dependencies
- ADR-0046

## Input Validation

- [ ] Input source: files in `TURN_TLS_DIR`
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: coturn keeps the old certificate
- [ ] Logging policy: one line per reload
