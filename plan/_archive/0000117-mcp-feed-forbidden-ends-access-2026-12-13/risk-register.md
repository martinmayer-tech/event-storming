---
title: "Risk Register - MCP feed forbidden ends access"
summary: "Risks of the feed refusal rule with their mitigations."
status: "active"
version: "0.24.72"
---
# Risk Register - MCP feed forbidden ends access

**Feature:** 0000117-mcp-feed-forbidden-ends-access
**Version:** 0.24.72

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A member regains access after the feed stops | low | low | A restart of the MCP process reconnects | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The stream answers 403 `forbidden` only to a caller with no role. Likelihood medium. | A passing 403 ends access until a restart | open |
