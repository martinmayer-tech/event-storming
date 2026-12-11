---
title: "Risk Register - Proximity voice"
summary: "Technical, operational, security, and compliance risks of proximity voice with their mitigations."
status: "active"
version: "0.16.0"
---
# Risk Register - Proximity voice

**Feature:** 0000025-proximity-voice
**Version:** 0.16.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A peer learns another peer's network address from ICE candidates | high | low | Only people with canvas access who joined voice get candidates. The panel note says voice links browsers directly. | open |
| R-002 | security | A client floods the server with signals or moves | medium | medium | 100 voice messages per 10 s per connection, 16 KiB per signal, and 50 people per canvas. A test sends 101 messages. | open |
| R-003 | security | A client sends a signal to a peer on another canvas | low | high | The server looks up the target in the roster of the sender's canvas only. A test signals across canvases. | open |
| R-004 | security | The TURN secret leaks through a response or a log | low | high | The route returns an HMAC credential only. A test scans responses and logs for the secret. | open |
| R-005 | security | A deployment keeps the local default TURN secret | medium | medium | The Compose comment and the README mark it as a local default, as for the PostgreSQL password. | open |
| R-006 | compliance | Audio or a signal body reaches a log or a disk | low | high | Audio flows between browsers. No log line holds a signal body or a point. A test scans the logs. | open |
| R-007 | technical | Fake media devices behave differently in CI Chromium | medium | medium | The Playwright spec uses Chromium flags for fake devices, and host candidates on one machine. | open |
| R-008 | technical | Both peers send an offer at once and the link fails | medium | medium | Only the peer with the lower id offers. A unit test checks the rule. | open |
| R-009 | operational | The CI Compose job fails because coturn exits or blocks a port | medium | medium | coturn runs with fixed ports in the loopback range of the runner. The job waits for every service. | open |
| R-010 | technical | The new **Voice** button breaks page tests that count buttons or mock the scene | medium | low | The test impact scan lists each page test, and U4 updates them. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A mesh of at most 6 links per browser carries a near group. Likelihood medium. | A later row adds a media server | open |
| A-002 | Host candidates link two browsers on one CI runner with no TURN. Likelihood medium. | The e2e spec starts coturn | open |
