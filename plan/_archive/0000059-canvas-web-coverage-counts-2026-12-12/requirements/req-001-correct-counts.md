---
title: "Requirement: REQ-001 - Correct counts"
summary: "Each component coverage doc reports counts that match its rows and its suite."
status: "active"
version: "0.24.2"
---
# Requirement: REQ-001 - Correct counts

**Feature:** 0000059-canvas-web-coverage-counts
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I read coverage counts that match the suites, so I can trust the doc.

## Functional Requirements
- Components: canvas-web, board-model, sync-server, and e2e docs only.
- `canvas-web`: Unit reads 343 and Integration reads 4, for 347.
- `board-model`: Unit reads 250, for 250.
- `sync-server`: Unit stays 91. Integration reads 244, for 335. A sentence says every case outside the unit list counts as integration (ADR-0075).
- `e2e` Vitest table: `perf/pairedGate.test.ts` gains a row of 11. `perf/report.test.ts` reads 8. The Total reads 54.
- `e2e` Playwright table: the Total reads 40.

## Acceptance Criteria
- [ ] AC-1: Totals match the suites
  - Given each component's Vitest or Playwright suite
  - When the agent counts it with the JSON or list reporter
  - Then each doc Total matches the count
- [ ] AC-2: Splits add up
  - Given a doc with Unit and Integration rows
  - When the agent adds the two
  - Then the sum equals the doc's first Total

## Dependencies
- None

## Input Validation

- [ ] Input source: not applicable, a docs change
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: not applicable
