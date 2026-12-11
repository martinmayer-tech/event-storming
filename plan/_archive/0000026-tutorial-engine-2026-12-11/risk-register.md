---
title: "Risk Register - Tutorial engine and first steps"
summary: "Technical, operational, security, and compliance risks of the tutorial engine with their mitigations."
status: "active"
version: "0.17.0"
---
# Risk Register - Tutorial engine and first steps

**Feature:** 0000026-tutorial-engine
**Version:** 0.17.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Another collaborator completes a step before the learner acts | medium | low | Each step body says group work counts. ADR-0038 records the choice. | open |
| R-002 | technical | A check over a large canvas slows rendering | low | medium | REQ-001 AC-3 holds a check under 10 ms for 2,000 stickies. The Performance gate runs on the PR. | open |
| R-003 | security | Progress in localStorage leaks canvas data to the next person on a shared browser | low | medium | Progress holds ids and positions only. Sign-out removes every tutorial key (REQ-004 AC-3). | open |
| R-004 | technical | A malformed stored value breaks the panel | low | medium | `load()` checks the shape and returns null (REQ-004 AC-2). | open |
| R-005 | operational | The new header button breaks a page test that counts header controls | low | low | The test impact scan found no such count. | open |
| R-006 | compliance | The panel fails WCAG 2.2 AA | low | high | Text states, focus rules from `usePanelFocus`, a live region, and an axe check in REQ-003 AC-3. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A step may count work by any collaborator. Likelihood medium. | A later row filters by the local actor | open |
| A-002 | localStorage is available in supported browsers. Likelihood medium. | The tutorial runs without saved progress | open |
