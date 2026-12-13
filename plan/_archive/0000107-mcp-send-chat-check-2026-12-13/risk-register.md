---
title: "Risk Register - MCP send chat check"
summary: "Technical risks of the MCP send chat check with their mitigations."
status: "active"
version: "0.24.62"
---
# Risk Register - MCP send chat check

**Feature:** 0000107-mcp-send-chat-check
**Version:** 0.24.62

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | One message covers every rule, so the agent cannot tell which failed | medium | low | The message names each rule | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The server and the tool run the same `normaliseChatText`. Likelihood medium. | The tool and the server disagree again | open |
