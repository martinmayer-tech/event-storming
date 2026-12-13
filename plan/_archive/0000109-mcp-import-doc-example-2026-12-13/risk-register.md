---
title: "Risk Register - MCP import doc example"
summary: "Technical risks of the import example fix with their mitigations."
status: "active"
version: "0.24.64"
---
# Risk Register - MCP import doc example

**Feature:** 0000109-mcp-import-doc-example
**Version:** 0.24.64

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The guard finds the example by its tool name and could miss a reworded block | low | low | It fails when it finds no example | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The other tool examples in the guide pass their schemas. Likelihood medium. | A later hunt pass finds them | open |
