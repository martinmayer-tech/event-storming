---
title: "Requirement: REQ-001 - Stable database and order tests"
summary: "A failed test points to a real fault, and stickies keep their creation order."
status: "active"
version: "0.24.95"
---
# Requirement: REQ-001 - Stable database and order tests

**Feature:** 0000143-database-test-stability
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I want a failed test to mean a real fault, so that I can trust the suite.

## Functional Requirements
- A new sticky has a later creation time than every earlier sticky of its process.
- A creation time runs at most 10 s ahead of the clock.
- Database tests wait up to 30 s for something that must happen.

## Acceptance Criteria
- [ ] AC-1: stickies keep creation order
  - Given stickies made in one millisecond
  - When a client lists them
  - Then they follow the order someone made them, and a clock that moved back does not hold the time ahead
- [ ] AC-2: a paused database fails no test
  - Given a Docker VM that pauses for seconds
  - When the full suite runs three times in a row
  - Then no test fails

## Dependencies
- ADR-0011

## Input Validation

- [ ] Input source: the clock
- [ ] Allowed character pattern: a number
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: none
