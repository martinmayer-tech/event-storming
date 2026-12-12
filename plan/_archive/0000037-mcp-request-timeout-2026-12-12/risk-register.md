---
title: "Risk Register - MCP request timeout"
summary: "Technical risks of the MCP request timeout with their mitigations."
status: "active"
version: "0.16.2"
---
# Risk Register - MCP request timeout

**Feature:** 0000037-mcp-request-timeout
**Version:** 0.16.2
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A slow but working 5 MiB import passes 30 s | low | low | The agent sees `0 timeout` and may retry. A repeat import adds no duplicates. | open |
| R-002 | technical | The server still applies a write after the client gives up | medium | low | The agent reads the canvas to check before it retries a write | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No REST call needs more than 30 s on a working server. Likelihood medium. | A slow import fails with `0 timeout` | open |
