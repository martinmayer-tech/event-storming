---
title: "Requirement: REQ-002 - Required settings"
summary: "A missing TURN setting stops Compose before any container starts."
status: "active"
version: "0.24.0"
---
# Requirement: REQ-002 - Required settings

**Feature:** 0000033-turn-production
**Source:** US-002
**Priority:** must-have

## User Story

As an operator, I get a refusal when a setting is missing, so that no default secret or open relay reaches production.

## Functional Requirements
- Component: Compose, with a test in e2e.
- The override reads each of the five settings with `${VAR:?message}`.
- The override holds no default value for any of them.

## Acceptance Criteria
- [ ] AC-1: The override requires every setting
  - Given the override file
  - When the test reads each setting reference
  - Then each of the five uses the `:?` form, and none uses `:-`
- [ ] AC-2: A missing setting stops Compose
  - Given every setting but `TURN_SECRET`
  - When `docker compose config` runs with the override
  - Then it exits non-zero and names `TURN_SECRET`

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: deployment environment variables
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: Compose stops with the setting name
- [ ] Logging policy: Compose prints the name, never a value
