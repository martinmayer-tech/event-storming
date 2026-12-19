---
title: "Risk Register - Awareness message limits"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.86"
---
# Risk Register - Awareness message limits

**Feature:** 0000134-awareness-message-limits
**Version:** 0.24.86

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The hook drops a real heartbeat, and the link reconnects | low | medium | The limit allows 20 updates in 10 s against the 3 to 4 a client sends, and a test checks a reconnect with the same client id | open |
| R-002 | technical | A Hocuspocus upgrade changes the hook | low | medium | The lockfile pins Hocuspocus, and integration tests cover the hook | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client needs an awareness field other than `heartbeat`. Likelihood medium. | That field stops reaching peers. The repository holds no reader of one. | open |
