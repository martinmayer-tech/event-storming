---
title: "Risk Register - Sticky text length unit"
summary: "Technical risks of the MCP length check with their mitigations."
status: "active"
version: "0.24.36"
---
# Risk Register - Sticky text length unit

**Feature:** 0000081-sticky-text-length-unit
**Version:** 0.24.36

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The listed JSON schema still says `maxLength` 500, which counts code points | high | low | The description names UTF-16 units, and the tool refuses locally | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No agent relies on the server error for long emoji text. Likelihood medium. | None, since both give an error | open |
