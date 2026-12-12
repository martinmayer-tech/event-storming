---
title: "Requirement: REQ-002 - Count guard"
summary: "A test fails when a coverage doc total drifts from its rows or misses a test file."
status: "active"
version: "0.24.2"
---
# Requirement: REQ-002 - Count guard

**Feature:** 0000059-canvas-web-coverage-counts
**Source:** US-002
**Priority:** must-have

## User Story

As a maintainer, I see a failing test when a coverage doc total drifts from its rows.

## Functional Requirements
- Component: e2e. A new file `src/e2e/repo/coverage-counts.test.ts`, with `repo/**/*.test.ts` in the Vitest include.
- The guard reads every `src/*/docs/test-coverage.md` and never writes one (ADR-0075).
- Rule 1: in each table, the rows whose first cell names a file in code font sum to the table's Total row. A cell such as "100, one per seed" counts by its leading number.
- Rule 2: where a doc holds Unit and Integration rows, their sum equals the doc's first Total.
- Rule 3: every `*.test.ts`, `*.test.tsx`, `*.spec.ts`, and `*.perf.ts` file under the component has a row. The guard skips `node_modules`, `dist`, `test-results`, and `tests-verify`.
- A doc with no Total row fails the guard.
- Each failure names the doc and both numbers, or the missing file.

## Acceptance Criteria
- [ ] AC-1: Drift fails the guard
  - Given a doc whose rows sum to 41 and whose Total reads 35
  - When the guard runs on it
  - Then the guard fails and names both numbers
  - And a doc missing a test file fails and names the file
- [ ] AC-2: The repo docs pass
  - Given the corrected docs
  - When the e2e Vitest suite runs
  - Then the guard passes for all five components

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: Markdown files in the repo
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the test fails with the doc path and the numbers
- [ ] Logging policy: not applicable
