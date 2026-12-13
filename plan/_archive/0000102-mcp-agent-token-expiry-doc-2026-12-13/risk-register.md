---
title: "Risk Register - MCP agent token expiry doc"
summary: "Technical risks of the expiry doc fix with their mitigations."
status: "active"
version: "0.24.57"
---
# Risk Register - MCP agent token expiry doc

**Feature:** 0000102-mcp-agent-token-expiry-doc
**Version:** 0.24.57

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The guard reads constants with a pattern and could miss a rename | low | low | It fails when the pattern finds nothing | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The MCP process cannot renew an agent token. Likelihood medium. | The guide misses a renewal path | open |
