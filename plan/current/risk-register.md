---
title: "Risk Register - Panel catch-up after reconnect"
summary: "Technical risks of the panel catch-up fix with their mitigations."
status: "active"
version: "0.24.9"
---
# Risk Register - Panel catch-up after reconnect

**Feature:** 0000054-panel-catch-up-after-reconnect
**Version:** 0.24.9

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A server restart resets the chat `seq` | low | low | The route treats a cursor above the latest as 0, and `insert` skips a known `seq`. | open |
| R-002 | technical | A gap holds more than 50 history changes | low | low | The older missed rows stay behind **Load older**. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A gap holds fewer than 50 history changes. Likelihood medium. | Older missed rows wait behind **Load older** | open |
