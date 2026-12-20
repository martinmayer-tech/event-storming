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
| R-001 | technical | A real hang takes 30 s to fail | low | low | CI still fails it | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A machine pause stays under about 10 s. Likelihood medium. | A 30 s limit can still expire | open |
