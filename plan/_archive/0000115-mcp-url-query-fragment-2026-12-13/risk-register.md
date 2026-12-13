---
title: "Risk Register - MCP URL query fragment"
summary: "Risks of the MCP base URL check with their mitigations."
status: "active"
version: "0.24.70"
---
# Risk Register - MCP URL query fragment

**Feature:** 0000115-mcp-url-query-fragment
**Version:** 0.24.70

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A config with a bare trailing `#` stops at start | low | low | The error names the variable | open |
| R-002 | security | User info in the base URL reaches a log or request line | low | medium | The config check refuses user info | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No operator sets a query or user info on purpose. Likelihood medium. | That operator gets the config error | open |
