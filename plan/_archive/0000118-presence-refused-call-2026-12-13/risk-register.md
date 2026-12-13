---
title: "Risk Register - Presence refused call"
summary: "Risks of the presence dispatch order with their mitigations."
status: "active"
version: "0.24.73"
---
# Risk Register - Presence refused call

**Feature:** 0000118-presence-refused-call
**Version:** 0.24.73

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A moved check changes a refusal code | low | medium | The route tests cover each code | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on a refused call for presence. Likelihood medium. | That client shows present only after an accepted call | open |
