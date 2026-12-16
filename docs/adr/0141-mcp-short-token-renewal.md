---
title: "ADR 0141: MCP short token renewal"
summary: "The MCP token source renews at the smaller of 60 s and half the token lifetime before expiry."
status: "proposed"
component: "agent-mcp"
version: "0.1.0"
---
# ADR-0141 - MCP short token renewal

**Feature:** 0000127-mcp-short-token-renewal
**Decided by:** agent
**Date:** 2026-12-16T21:37:54Z

## Context

ADR-0034 renews an access token 60 s before it expires. A provider can issue tokens of 60 s or less. Such a token always sits inside the lead, so each call renews first. The code review probe saw 6 provider requests for 5 calls.

## Decision

- The token source records each token's lifetime from `expires_in`, or from the `exp` claim and the receipt time.
- It renews when the time left is at most the smaller of 60 s and half the lifetime.
- With no known lifetime, the lead stays 60 s.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A fixed lead of 10 s | One constant | A 5 s token still renews on each call | It moves the fault, not removes it |
| A minimum gap between renewals | Caps provider load | The token can expire inside the gap | Calls would then fail with 401 |

## Consequences

**Positive:**
- A short token renews at most twice per lifetime.

**Negative:**
- The source keeps one more number per token.
