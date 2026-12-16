---
title: "Requirement: REQ-001 - Facilitator usability kit"
summary: "A test plan, a session script, and a findings template let the human run usability sessions."
status: "active"
version: "0.24.33"
---
# Requirement: REQ-001 - Facilitator usability kit

**Feature:** 0000125-facilitator-usability-kit
**Source:** US-001
**Priority:** must-have

## User Story

As the human, I run a usability session from a written plan and script, so that real facilitators test the app and the tutorial.

## Functional Requirements
- Component: docs, with a guard test in canvas-web (ADR-0140).
- `docs/usability/test-plan.md` states goals, participants, setup, tasks, measures, and ethics.
- `docs/usability/session-script.md` walks a facilitator through every tutorial step and the collaboration tasks, with a second person on the canvas.
- `docs/usability/findings-template.md` records each finding with severity and no personal data.
- The README links to the kit.

## Acceptance Criteria
- [ ] AC-1: Plan complete
  - Given `docs/usability/test-plan.md`
  - When a reader opens it
  - Then it holds the headings Goals, Participants, Setup, Tasks, Measures, and Ethics and data
- [ ] AC-2: Script covers the tutorial
  - Given `TUTORIAL_STEPS` in canvas-web
  - When the guard test reads `docs/usability/session-script.md`
  - Then the script names every step id in code font
  - But the test fails when one id is missing
- [ ] AC-3: Findings carry no names
  - Given `docs/usability/findings-template.md`
  - When a reader opens it
  - Then it uses participant codes such as P1 and asks for no name or email

## Dependencies
- ADR-0038

## Input Validation

- [ ] Input source: none. The kit takes no input into the app.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: findings hold participant codes, never names
