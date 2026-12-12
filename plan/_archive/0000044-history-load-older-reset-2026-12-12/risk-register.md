---
title: "Risk Register - History load older reset"
summary: "Technical risks of the History load older reset with their mitigations."
status: "active"
version: "0.24.2"
---
# Risk Register - History load older reset

**Feature:** 0000044-history-load-older-reset
**Version:** 0.24.2

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A late older page from a closed open adds rows to the new open | low | low | The generation check drops it. A test checks the rows. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The panel stays mounted while closed. Likelihood medium. | The bug would not occur, and the fix changes nothing | open |
