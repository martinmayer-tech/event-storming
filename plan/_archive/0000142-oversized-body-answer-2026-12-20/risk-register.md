---
title: "Risk Register - Answer to an oversized upload"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.94"
---
# Risk Register - Answer to an oversized upload

**Feature:** 0000142-oversized-body-answer
**Version:** 0.24.94

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A caller holds sockets open with slow uploads | low | low | The 5 s limit, and a refusal comes only after the access check | open |
| R-002 | technical | The read loop change leaves a listener behind | low | low | Tests check the listeners and run every body test | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A client that sends more than 32 MiB past a cap can lose the answer. Likelihood medium. | That client sees a closed connection, as before. | open |
