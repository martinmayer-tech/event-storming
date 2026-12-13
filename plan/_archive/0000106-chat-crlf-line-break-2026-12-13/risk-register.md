---
title: "Risk Register - Chat CRLF line break"
summary: "Technical risks of the chat CRLF fix with their mitigations."
status: "active"
version: "0.24.61"
---
# Risk Register - Chat CRLF line break

**Feature:** 0000106-chat-crlf-line-break
**Version:** 0.24.61

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | The conversion lets another control character through | low | medium | Only CR changes. The control check runs on the result. | open |
| R-002 | technical | A reader gets a CR from an older server | low | low | Servers and clients ship together | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on a 400 for a CR. Likelihood medium. | That client sees 201 | open |
