---
title: "Risk Register - Supported coturn release and relay limits"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.89"
---
# Risk Register - Supported coturn release and relay limits

**Feature:** 0000137-coturn-upgrade
**Version:** 0.24.89

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A blocked range refuses a real peer | low | high | A probe relays to a public address and gets 403 for private and special ones | open |
| R-002 | technical | The quota cuts off a person in a busy spot | low | medium | Twelve relays cover six links on two TURN URLs | open |
| R-003 | technical | The certificate reload stops working | low | medium | A probe sends `SIGUSR2` and reads the reload line in the log | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A browser opens one relay per TURN URL for each voice link. Likelihood medium. | A device with several network routes meets the quota sooner and loses some spare routes. | open |
