---
title: "Requirement: REQ-001 - Sign-out failure"
summary: "A failed sign-out shows an alert and lets the person try again, and a running sign-out takes no second press."
status: "active"
version: "0.24.4"
---
# Requirement: REQ-001 - Sign-out failure

**Feature:** 0000046-sign-out-failure
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in person, I learn when sign-out fails and can try again, so I never think I left when I did not.

## Functional Requirements
- Component: canvas-web.
- While sign-out runs, the **Sign out** button reads "Signing out" and stays disabled (ADR-0062).
- If sign-out rejects, the user menu shows the alert "Sign-out did not finish. Try again." and enables the button.
- A new press clears the alert and runs sign-out again.

## Acceptance Criteria
- [ ] AC-1: A failed sign-out shows an alert
  - Given a signed-in person whose sign-out step rejects
  - When the person presses **Sign out**
  - Then the menu shows the alert "Sign-out did not finish. Try again."
  - And the **Sign out** button takes a retry
- [ ] AC-2: A running sign-out takes no second press
  - Given a sign-out that has not finished
  - When the person looks at the menu
  - Then the button reads "Signing out" and takes no press
  - But a retry after a failure runs sign-out again and clears the alert

## Dependencies
- None

## Input Validation

- [ ] Input source: the **Sign out** button
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the alert shows and the button enables
- [ ] Logging policy: the menu logs nothing
