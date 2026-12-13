---
title: "Requirement: REQ-001 - Progress body limit doc"
summary: "The agent guide and the OpenAPI intro state the 256 KiB tutorial progress body cap."
status: "active"
version: "0.24.6"
---
# Requirement: REQ-001 - Progress body limit doc

**Feature:** 0000103-progress-body-limit-doc
**Source:** US-001
**Priority:** must-have

## User Story

As a client author, I read every request body cap in the agent guide and the OpenAPI intro.

## Functional Requirements
- Component: e2e (ADR-0119).
- `docs/agent-api.md` states 262,144 bytes for tutorial progress in its limits table and its `body-too-large` row.
- The OpenAPI intro states 262144 bytes for the tutorial progress route.
- The agent doc guard reads the cap from `src/sync-server/src/tutorialProgress.ts` and checks both docs.

## Acceptance Criteria
- [ ] AC-1: Cap stated
  - Given `tutorialProgress.ts` caps a progress body at 262,144 bytes
  - When the guard reads the agent guide and the OpenAPI spec
  - Then the guide states "262,144 bytes" twice
  - And the OpenAPI intro states "262144 bytes"

## Dependencies
- None

## Input Validation

- [ ] Input source: repo files
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the guard fails and names the doc
- [ ] Logging policy: none
