---
title: "Risk Register - Backlog id counter check"
summary: "Risks of the counter floor with their mitigations."
status: "active"
version: "0.24.81"
---
# Risk Register - Backlog id counter check

**Feature:** 0000129-backlog-id-counter-check
**Version:** 0.24.81

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A stray seven-digit name raises the counter far | low | low | Ids only grow, so no id repeats | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Every id in use appears in a plan name or a roadmap row. Likelihood medium. | An id used elsewhere can repeat | open |
