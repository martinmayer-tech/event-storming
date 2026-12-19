---
title: "Backlog Entry: 0000140 - MCP token endpoint check"
summary: "MCP token endpoint check, from the security scan of 2026-12-19."
status: "open"
priority: "low"
theme: "credentials"
---
# Backlog Entry: 0000140 - MCP token endpoint check

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

`src/agent-mcp/src/tokenSource.ts` sends the refresh token to the `token_endpoint` that the provider discovery document names. It does not check the scheme. `config.ts` already requires HTTPS or loopback for the issuer.

A code reading found this. No test has reproduced it.

## Suggested Action

Apply the issuer rule to the token endpoint, and refuse any other URL with a clear error.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
