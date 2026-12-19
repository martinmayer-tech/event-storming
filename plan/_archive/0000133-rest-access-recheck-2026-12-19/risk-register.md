---
title: "Risk Register - REST access recheck"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.85"
---
# Risk Register - REST access recheck

**Feature:** 0000133-rest-access-recheck
**Version:** 0.24.85

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | An await slips in between the check and the change | low | medium | The check is the last await before the change, and a comment says so | open |
| R-002 | technical | The extra reads slow each write | low | low | The p95 test keeps its 200 ms limit | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The second check costs at most three short store reads. Likelihood medium. | Write latency rises. The p95 test shows it. | open |
