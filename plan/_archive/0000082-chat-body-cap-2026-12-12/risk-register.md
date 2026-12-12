---
title: "Risk Register - Chat body cap"
summary: "Technical risks of the larger chat body cap with their mitigations."
status: "active"
version: "0.24.37"
---
# Risk Register - Chat body cap

**Feature:** 0000082-chat-body-cap
**Version:** 0.24.37

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A larger body costs more memory per request | low | low | The cap stays at 8192 bytes, as on the sticky routes | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on a 4096-byte refusal for chat. Likelihood medium. | None, since the text rule still refuses long text | open |
