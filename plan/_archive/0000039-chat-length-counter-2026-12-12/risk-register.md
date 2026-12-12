---
title: "Risk Register - Chat length counter"
summary: "Technical risks of the chat length counter with their mitigations."
status: "active"
version: "0.23.3"
---
# Risk Register - Chat length counter

**Feature:** 0000039-chat-length-counter
**Version:** 0.23.3
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The counter disagrees with the server for a draft with a control character | low | low | Send still runs `normaliseChatText`, and the error stays | open |
| R-002 | technical | A screen reader reads the counter on every key press | low | low | The counter sits outside any live region. The field's description holds it. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A counter outside a live region is enough. Likelihood medium. | A screen reader user hears the count only on focus | open |
