---
title: "Risk Register - Voice rejoin after reconnect"
summary: "Technical risks of the voice rejoin fix with their mitigations."
status: "active"
version: "0.24.8"
---
# Risk Register - Voice rejoin after reconnect

**Feature:** 0000053-voice-rejoin-after-reconnect
**Version:** 0.24.8

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A status change without a socket drop rebuilds live links | low | low | Links close only when the roster `self` changes. | open |
| R-002 | technical | The rejoin meets a full voice room | low | low | The server answers `voice-full`, and the panel shows it. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A repeat `voice-join` on a live socket keeps the same peer id. Likelihood medium. | Each status change rebuilds the links | open |
