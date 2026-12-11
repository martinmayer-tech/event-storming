---
title: "Backlog Entry: 0000023 - MCP server token renewal"
summary: "agent-mcp keeps an OpenID Connect token as it is and loses access when the token expires."
status: "open"
priority: "medium"
theme: "agent"
---
# Backlog Entry: 0000023 - MCP server token renewal

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-11

---

## Problem

Quirk Q-7 in `src/agent-mcp/docs/quirks.md`: `src/agent-mcp/src/config.ts` reads the token once at start and never renews it. When an OpenID Connect token expires, the sync server refuses it and the feed reports `401 access-lost`. An agent token does not expire, so only OpenID Connect tokens hit this.

## Suggested Action

Let the MCP server renew an OpenID Connect token before expiry. A refresh token or a token command could supply it. The feed then reconnects with the new token.

## Why Deferred

Filed when the human set the backlog goal on 2026-12-11.
