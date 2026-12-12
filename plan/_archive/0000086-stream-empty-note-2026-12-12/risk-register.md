---
title: "Risk Register - Stream empty note"
summary: "Technical risks of the event sticky shape fix with their mitigations."
status: "active"
version: "0.24.41"
---
# Risk Register - Stream empty note

**Feature:** 0000086-stream-empty-note
**Version:** 0.24.41

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The two `readSticky` copies drift again | low | low | A test writes the raw map and compares the event with `GET /stickies/{id}` | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No reader relies on `note: ""` in `sticky.added`. Likelihood medium. | That reader sees no note key, as `GET /stickies` already gives | open |
