---
title: "Requirement: REQ-001 - Private security reports"
summary: "Reports and open weaknesses stay private until a fix merges."
status: "active"
version: "0.24.97"
---
# Requirement: REQ-001 - Private security reports

**Feature:** 0000145-security-policy
**Source:** US-001
**Priority:** must-have

## User Story

As a person who finds a weakness, I want a private way to report it, so that nobody can use it before the fix.

## Functional Requirements
- `SECURITY.md` links to the private report form.
- The README links to `SECURITY.md`.
- The policy keeps an open weakness out of public files.

## Acceptance Criteria
- [ ] AC-1: a private route exists
  - Given a person on the GitHub page
  - When they open the Security tab
  - Then GitHub offers a private report, and `SECURITY.md` and the README point to it
- [ ] AC-2: open weaknesses stay private
  - Given a maintainer who finds a weakness
  - When they read `SECURITY.md`
  - Then it tells them to use a draft advisory, and no public file

## Dependencies
- ADR-0150 to ADR-0158

## Input Validation

- [ ] Input source: a report
- [ ] Allowed character pattern: text
- [ ] maximum length: not applicable
- [ ] Failure behaviour: none
- [ ] Logging policy: GitHub form
