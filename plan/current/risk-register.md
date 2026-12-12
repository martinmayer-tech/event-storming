---
title: "Risk Register - History delete merge"
summary: "Technical risks of the merge check with their mitigations."
status: "active"
version: "0.24.27"
---
# Risk Register - History delete merge

**Feature:** 0000072-history-delete-merge
**Version:** 0.24.27

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The check splits entries that should merge | low | low | The existing merge tests still run | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No reader relies on an update folding into a delete. Likelihood medium. | None, since the folded entry was wrong | open |
