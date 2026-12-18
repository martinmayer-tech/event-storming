---
title: "Risk Register - MCP chat trimmed text"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.84"
---
# Risk Register - MCP chat trimmed text

**Feature:** 0000132-mcp-chat-trimmed-text
**Version:** 0.24.84

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A caller relies on the raw text in the request | low | low | The server stores the normalised text already | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The server normalises chat text with the same function. Likelihood medium. | Stored text could differ | open |
