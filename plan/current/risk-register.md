---
title: "Risk Register - MCP change feed renewal retry"
summary: "Technical risks of the MCP change feed renewal retry fix with their mitigations."
status: "active"
version: "0.16.3"
---
# Risk Register - MCP change feed renewal retry

**Feature:** 0000058-mcp-feed-renewal-retry
**Version:** 0.16.3

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A provider answers a dead refresh token with a 5xx, so the feed keeps retrying | low | low | The backoff caps at 30 s, and each failure logs `token-renewal-failed`. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The provider answers a refused refresh token with 400 or 401. Likelihood medium. | The feed retries in place of ending access | open |
