---
title: "Requirement: REQ-001 - Clean-clone baseline install"
summary: "The baseline command installs locked packages before it runs the suite."
status: "active"
version: "0.24.11"
---
# Requirement: REQ-001 - Clean-clone baseline install

**Feature:** 0000128-clean-clone-baseline-install
**Source:** US-001
**Priority:** must-have

## User Story

As the agent, I run the baseline in a clean clone, so that it measures committed files only.

## Functional Requirements
- Component: e2e guards the repo config (ADR-0143).
- `baselineCommand` in `product.yml` runs `pnpm install --frozen-lockfile` before `pnpm test`.

## Acceptance Criteria
- [ ] AC-1: Install first
  - Given `product.yml`
  - When the repo test reads `baselineCommand`
  - Then it runs `pnpm install --frozen-lockfile` and then `pnpm test`, joined by `&&`
- [ ] AC-2: Clean clone passes
  - Given a clean clone of HEAD
  - When `clean-clone-test.mjs` runs `baselineCommand`
  - Then the run exits 0

## Dependencies
- ADR-0004

## Input Validation

- [ ] Input source: `product.yml`, a committed file
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: 1000 characters, as `baseline-command.mjs` checks
- [ ] Failure behaviour: the repo test fails
- [ ] Logging policy: unchanged
