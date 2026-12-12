---
title: "Risk Register - Voice step with a listener"
summary: "Technical, operational, security, and compliance risks of the listener check with their mitigations."
status: "active"
version: "0.21.0"
---
# Risk Register - Voice step with a listener

**Feature:** 0000030-tutorial-voice-listener
**Version:** 0.21.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A browser never lists `remote-inbound-rtp` for audio | low | low | **Skip step** stays. The P0 spike shows Chromium lists it. | open |
| R-002 | operational | A lone learner can't complete the voice step | high | low | The step text asks for a second person near, and **Skip step** stays | open |
| R-003 | technical | The stats poll leaks a timer after leave | medium | medium | REQ-001 AC-3 checks that leave stops the poll | open |
| R-004 | technical | The browser test flakes on the receiver report delay | medium | low | The test waits up to 10 s. The spike saw about 3 s. | open |
| R-005 | security | The tutorial opens a microphone without a press | low | high | Only **Join voice** calls `join`. REQ-002 keeps the tutorial read-only on voice. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Browsers list an audio `remote-inbound-rtp` record once the receiver reports. Likelihood medium. | The step needs **Skip step** in that browser | open |
