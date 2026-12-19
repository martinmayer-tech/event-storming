---
title: "Risk Register - Event stream token outside the URL"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.93"
---
# Risk Register - Event stream token outside the URL

**Feature:** 0000141-event-stream-url-token
**Version:** 0.24.93

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | An outside client still sends `?token=` | medium | medium | The server answers 401, and the agent guide shows both other ways | open |
| R-002 | technical | The answer echoes the token as a subprotocol | low | medium | A test reads the chosen subprotocol | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A client outside this repository that uses `?token=` can change to a header. Likelihood medium. | That client gets 401 until it changes. | open |
