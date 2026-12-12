---
title: "Requirement: REQ-002 - Warm start timing"
summary: "The start-time test measures a warm start against the 2 s limit."
status: "active"
version: "0.16.1"
---
# Requirement: REQ-002 - Warm start timing

**Feature:** 0000034-mcp-start-timing-flake
**Source:** US-002
**Priority:** must-have

## User Story

As a maintainer, I get a start-time test that measures the start path, so that CI stays green on a loaded runner.

## Functional Requirements
- Component: agent-mcp, test only.
- The config-error test block starts the main module once, untimed, before the timed starts. That run fills the `tsx` transform cache.
- The timed starts keep the 2,000 ms limit.

## Acceptance Criteria
- [ ] AC-1: The timed starts follow a warm start
  - Given the config-error test block
  - When it runs
  - Then one untimed start runs first, and each timed start exits with code 1 in under 2,000 ms

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: none, test only
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: not applicable
