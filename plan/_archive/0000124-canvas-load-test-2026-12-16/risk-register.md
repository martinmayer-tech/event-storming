---
title: "Risk Register - Canvas load test"
summary: "Risks of the load test with their mitigations."
status: "active"
version: "0.24.77"
---
# Risk Register - Canvas load test

**Feature:** 0000124-canvas-load-test
**Version:** 0.24.77

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The runner's own CPU skews latency | medium | medium | The report states the host and the actor counts | open |
| R-002 | operational | Agent tokens outlive the run | low | low | Each token lasts 1 day on a memory server | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | One test user can hold many sessions. Likelihood medium. | The run needs more test users | open |
