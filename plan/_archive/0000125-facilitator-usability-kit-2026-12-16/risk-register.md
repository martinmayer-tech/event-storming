---
title: "Risk Register - Facilitator usability kit"
summary: "Risks of the usability kit with their mitigations."
status: "active"
version: "0.24.78"
---
# Risk Register - Facilitator usability kit

**Feature:** 0000125-facilitator-usability-kit
**Version:** 0.24.78

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The tutorial changes and the script drifts | medium | low | The guard test fails on a missing step id | open |
| R-002 | compliance | A findings file in the repo holds a participant name | low | medium | The template uses codes and the plan forbids names | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Five facilitators per round find most usability faults. Likelihood medium. | The human runs a second round | open |
