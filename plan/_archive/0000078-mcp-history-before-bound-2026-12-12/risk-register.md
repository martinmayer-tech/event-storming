---
title: "Risk Register - MCP history before bound"
summary: "Technical risks of the before bound with their mitigations."
status: "active"
version: "0.24.33"
---
# Risk Register - MCP history before bound

**Feature:** 0000078-mcp-history-before-bound
**Version:** 0.24.33

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The refinement drops the pattern from the listed JSON schema | low | low | A test reads the listed schema | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No agent relies on the server error for a large `before`. Likelihood medium. | None, since both give an error | open |
