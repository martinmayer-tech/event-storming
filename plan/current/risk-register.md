---
title: "Risk Register - MCP read chat pair check"
summary: "Technical risks of the read_chat pair check with their mitigations."
status: "active"
version: "0.24.65"
---
# Risk Register - MCP read chat pair check

**Feature:** 0000110-mcp-read-chat-pair-check
**Version:** 0.24.65

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A refined schema could drop the field list from the tool list | low | medium | A test reads the listed schema | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The SDK lists a refined object schema with its properties, as for `update_sticky`. Likelihood medium. | Hosts lose the field list | open |
