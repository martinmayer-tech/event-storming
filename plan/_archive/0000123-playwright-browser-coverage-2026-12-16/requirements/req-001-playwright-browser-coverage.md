---
title: "Requirement: REQ-001 - Playwright browser coverage"
summary: "The end-to-end suite runs in Chromium, Firefox, and WebKit."
status: "active"
version: "0.24.8"
---
# Requirement: REQ-001 - Playwright browser coverage

**Feature:** 0000123-playwright-browser-coverage
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I see the suite pass in Chromium, Firefox, and WebKit before a merge.

## Functional Requirements
- Component: e2e and the CI end-to-end job (ADR-0137).
- The config holds the `chromium`, `firefox`, and `webkit` projects. Only `chromium` sets the fake media flags.
- The two tests that need a fake microphone run in Chromium only. Every other test runs in all three.
- CI installs all three browsers.

## Acceptance Criteria
- [ ] AC-1: Three engines
  - Given the Playwright config and the CI workflow
  - When the end-to-end job runs
  - Then each spec runs in Chromium, Firefox, and WebKit, apart from the two fake microphone tests
  - And every test passes in each engine

## Dependencies
- ADR-0009, ADR-0036

## Input Validation

- [ ] Input source: not applicable
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a failed engine fails the job
- [ ] Logging policy: the HTML report names the engine
