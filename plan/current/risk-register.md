---
title: "Risk Register - Tutorial actions survive a reload"
summary: "Technical, operational, security, and compliance risks of the saved step actions with their mitigations."
status: "active"
version: "0.22.0"
---
# Risk Register - Tutorial actions survive a reload

**Feature:** 0000031-tutorial-reload-events
**Version:** 0.22.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A crafted record adds a field or a long list | low | low | The loader keeps known names only, at most one of each | open |
| R-002 | technical | The save effect loops or writes on every render | medium | low | The panel saves only when the stored names or heard state change. A unit test counts saves. | open |
| R-003 | operational | An older build meets a version 3 record | low | low | The older loader rejects it, and the learner restarts the tutorial | open |
| R-004 | technical | Stored events from a past step complete a later step | medium | medium | A step change empties `events`. REQ-001 AC-2 checks it. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No check counts repeats of one event. Likelihood medium. | A later step needs a count field | open |
