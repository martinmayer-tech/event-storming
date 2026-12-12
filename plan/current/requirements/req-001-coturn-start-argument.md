---
title: "Requirement: REQ-001 - coturn start argument"
summary: "coturn starts from an empty configuration file, so its log holds no empty argument error."
status: "active"
version: "0.24.1"
---
# Requirement: REQ-001 - coturn start argument

**Feature:** 0000042-coturn-start-argument
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I read a coturn start log free of false errors. A real fault then stands out.

## Functional Requirements
- Files: `docker-compose.yml` and `deploy/coturn/compose.production.yml`.
- Each coturn command drops `-n` and starts with `-c` and `/dev/null`, an empty configuration file (ADR-0057).
- Every other coturn argument stays as it is.
- A new e2e test file checks both commands.

## Acceptance Criteria
- [ ] AC-1: Both commands name an empty configuration file
  - Given `docker-compose.yml` and the production override
  - When the test reads each coturn command
  - Then neither holds `-n`
  - And each holds `-c` followed by `/dev/null`
- [ ] AC-2: coturn starts without the false error
  - Given the Compose coturn service
  - When it starts
  - Then its log holds no `Unknown argument` error and no `Cannot find config file` warning
  - And it answers a STUN binding request on port 3478

## Dependencies
- None

## Input Validation

- [ ] Input source: the Compose files
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged. A missing production setting still stops Compose.
- [ ] Logging policy: raw value not logged
