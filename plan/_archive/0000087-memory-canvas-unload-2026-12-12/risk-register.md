---
title: "Risk Register - Memory canvas unload"
summary: "Technical risks of the memory document store with their mitigations."
status: "active"
version: "0.24.42"
---
# Risk Register - Memory canvas unload

**Feature:** 0000087-memory-canvas-unload
**Version:** 0.24.42

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | Memory mode grows with each canvas until a restart | low | low | The contract states it. Production uses PostgreSQL. | open |
| R-002 | technical | A test counts the server logs and meets the new canvas log lines | low | low | The full suite runs before P3 | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No test relies on a memory canvas that empties on unload. Likelihood medium. | That test fails in the full suite and the run fixes it | open |
