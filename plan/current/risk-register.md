---
title: "Risk Register - Stable database and order tests"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.95"
---
# Risk Register - Stable database and order tests

**Feature:** 0000143-database-test-stability
**Version:** 0.24.95

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A sticky gets a time slightly ahead of the clock | medium | low | The time runs at most 10 s ahead, and only during a burst | open |
| R-002 | technical | Longer limits hide a slow server | low | medium | The latency tests keep their own limits | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No process adds more than 10,000 stickies in one burst. Likelihood medium. | Some stickies of that burst sort by id, as before. | open |
