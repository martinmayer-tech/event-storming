---
title: "Risk Register - MCP token endpoint check"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.92"
---
# Risk Register - MCP token endpoint check

**Feature:** 0000140-mcp-token-endpoint-check
**Version:** 0.24.92

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A provider answers discovery with a redirect | low | medium | The log shows `token-renewal-failed` with status 0, and the guide tells the operator to set the final issuer | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No provider needs a redirect for its discovery document or its token endpoint. Likelihood medium. | Renewal fails, and the log names the problem. | open |
