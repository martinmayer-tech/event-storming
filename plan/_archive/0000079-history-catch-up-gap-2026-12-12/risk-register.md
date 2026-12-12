---
title: "Risk Register - History catch-up gap"
summary: "Technical risks of the catch-up paging with their mitigations."
status: "active"
version: "0.24.34"
---
# Risk Register - History catch-up gap

**Feature:** 0000079-history-catch-up-gap
**Version:** 0.24.34

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A push during the catch-up drops out when the panel replaces rows | low | medium | The replacement keeps each shown row newer than the pages | open |
| R-002 | operational | A long outage costs several requests | low | low | At most 4 pages | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Rows that the replacement drops stay reachable through **Load older**. Likelihood medium. | A person loads them again | open |
