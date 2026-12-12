---
title: "Risk Register - Chat restart catch-up"
summary: "Technical risks of the full-page Chat catch-up with their mitigations."
status: "active"
version: "0.24.35"
---
# Risk Register - Chat restart catch-up

**Feature:** 0000080-chat-restart-catch-up
**Version:** 0.24.35

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A catch-up reads up to 200 messages instead of the gap | medium | low | The server caps chat at 200 messages | open |
| R-002 | technical | A new run with no near message below the shown seq keeps the old rows | low | low | No new message goes missing, and the next reopen lists afresh | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A new run that kept any near message below the shown seq reveals the reset. Likelihood medium. | Old rows stay beside the new ones | open |
