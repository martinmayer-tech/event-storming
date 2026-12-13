---
title: "Risk Register - MCP doc tool count"
summary: "Technical risks of the tool count fix with their mitigations."
status: "active"
version: "0.24.50"
---
# Risk Register - MCP doc tool count

**Feature:** 0000095-mcp-doc-tool-count
**Version:** 0.24.50

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A later tool changes the count again | medium | low | The docs test fails until each doc agrees | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Every count claim uses the form "N tools". Likelihood medium. | The test misses a claim in another form | open |
