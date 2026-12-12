---
title: "Risk Register - MCP chat cursor"
summary: "Technical risks of the cursor schema with their mitigations."
status: "active"
version: "0.24.29"
---
# Risk Register - MCP chat cursor

**Feature:** 0000074-mcp-chat-cursor
**Version:** 0.24.29

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A number above 15 digits reaches the server | low | low | The schema caps the number at 999,999,999,999,999 | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No agent relies on the input error for a numeric `after`. Likelihood medium. | None, since the error blocked the documented use | open |
