---
title: "Risk Register - Limit on live edits"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.96"
---
# Risk Register - Limit on live edits

**Feature:** 0000144-live-edit-rate-limit
**Version:** 0.24.96

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A large offline edit waits | low | low | It travels as one message, and 16 MiB pass at once | open |
| R-002 | technical | A wait blocks a server stop | low | high | A close ends each wait, and a test stops a server during a flood | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A person never sends more than 200 live messages a second for more than 5 s. Likelihood medium. | Their edits arrive late, and none is lost. | open |
