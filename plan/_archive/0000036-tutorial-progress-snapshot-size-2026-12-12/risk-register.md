---
title: "Risk Register - Progress on large canvases"
summary: "Technical risks of the trimmed progress record with their mitigations."
status: "active"
version: "0.23.2"
---
# Risk Register - Progress on large canvases

**Feature:** 0000036-tutorial-progress-snapshot-size
**Version:** 0.23.2
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A page from before this release reads a trimmed record and counts every sticky as new | low | low | The pull runs once at page start, so an old page never reads a later record | open |
| R-002 | technical | The panel snapshots an unsynced canvas | low | low | The snapshot runs when the person opens the panel | open |
| R-003 | technical | A trimmed record still passes 256 KiB | low | medium | Without stickies a record holds a phase, a step id, 3 short events, and a flag | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A page loaded before this release never pulls a trimmed record. Likelihood medium. | That page counts every sticky as new on a trimmed step | open |
