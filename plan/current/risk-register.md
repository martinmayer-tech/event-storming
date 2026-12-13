---
title: "Risk Register - Main config check order"
summary: "Technical risks of the start-up order change with their mitigations."
status: "active"
version: "0.24.54"
---
# Risk Register - Main config check order

**Feature:** 0000099-main-config-check-order
**Version:** 0.24.54

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A start with both faults now reports storage first | low | low | The contract already states this order | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No deploy script relies on the TURN check coming first. Likelihood medium. | A script reads a different first failure | open |
