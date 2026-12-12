---
title: "Risk Register - MCP sticky id schema case"
summary: "Technical risks of the MCP id pattern fix with their mitigations."
status: "active"
version: "0.24.45"
---
# Risk Register - MCP sticky id schema case

**Feature:** 0000090-mcp-sticky-id-schema-case
**Version:** 0.24.45

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A later pattern adds a regex flag again | low | low | A test checks the advertised pattern against an upper-case id | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No other agent-mcp schema relies on a regex flag. Likelihood medium. | That schema has the same gap. A grep of `src/` found none. | open |
