---
title: "Risk Register - Chat reset after a restart"
summary: "Technical risks of the chat reset fix with their mitigations."
status: "active"
version: "0.24.15"
---
# Risk Register - Chat reset after a restart

**Feature:** 0000060-chat-seq-reset-after-restart
**Version:** 0.24.15

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A message that comes into range after a pan looks like a reset | low | low | Within one server run, a lower `seq` always has an earlier `at`. A false reset only reloads the list. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The server clock moves forward across a restart. Likelihood medium. | A push after a restart sorts with the old rows until the next catch-up | open |
