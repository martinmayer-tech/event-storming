---
title: "Requirement: REQ-001 - Firefox keyboard test order"
summary: "The keyboard test passes in each engine with no expected failure."
status: "active"
version: "0.24.9"
---
# Requirement: REQ-001 - Firefox keyboard test order

**Feature:** 0000126-firefox-canvas-tab-trap
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I see the keyboard test pass in each engine with no expected failure.

## Functional Requirements
- Component: e2e (ADR-0138).
- `tabTo` presses Shift+Tab when the target comes before the focused element in page order, and Tab otherwise.
- The Firefox `test.fail` goes.

## Acceptance Criteria
- [ ] AC-1: Keyboard test in each engine
  - Given the keyboard spec with no `test.fail`
  - When it runs in Chromium, Firefox, and WebKit
  - Then each run passes
  - And the spec still calls no pointer or fill method

## Dependencies
- ADR-0137

## Input Validation

- [ ] Input source: not applicable
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the test fails
- [ ] Logging policy: unchanged
