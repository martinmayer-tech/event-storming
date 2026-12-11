---
title: "Risk Register - Proximity chat and voice tutorial"
summary: "Technical, operational, security, and compliance risks of the proximity steps with their mitigations."
status: "active"
version: "0.20.0"
---
# Risk Register - Proximity chat and voice tutorial

**Feature:** 0000029-tutorial-proximity
**Version:** 0.20.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A blocked microphone stops the voice step | medium | low | The voice panel shows "Microphone blocked", and **Skip step** stays | open |
| R-002 | security | The tutorial opens a microphone without a press | low | high | Only **Join voice** calls `join`. REQ-003 keeps the tutorial read-only on voice. | open |
| R-003 | security | A chat event leaks message text | low | medium | `onSend` takes no argument. REQ-002 checks it. | open |
| R-004 | operational | 0000028 tests count 20 steps | high | low | P2 updates each count that the test impact scan names | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A learner can finish alone. Likelihood medium. | A later row adds a listener step | open |
