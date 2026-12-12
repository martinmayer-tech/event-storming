---
title: "Risk Register - Progress stickies shape"
summary: "Technical risks of the start sticky check with their mitigations."
status: "active"
version: "0.24.47"
---
# Risk Register - Progress stickies shape

**Feature:** 0000092-progress-stickies-shape
**Version:** 0.24.47

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A stored record with a non-object start sticky stays stored | low | low | canvas-web drops it on load and takes a fresh start | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | canvas-web writes only objects in the list. Likelihood medium. | The tutorial loses saved progress on that canvas | open |
