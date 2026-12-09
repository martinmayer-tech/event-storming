---
title: "Backlog Entry: 0000012 - WebSocket origin allowlist"
summary: "The sync server accepts WebSocket upgrades from any origin."
status: "open"
priority: "high"
theme: "security"
---
# Backlog Entry: 0000012 - WebSocket origin allowlist

**Source feature:** 0000001-walking-skeleton

**Source phase:** P3

**Deferral source:** discovered mid-flight

**Date filed:** 2026-12-09

---

## Problem

`src/sync-server/src/index.ts` accepts a WebSocket upgrade from any `Origin`. A web page in the same browser can open `ws://localhost:1234` and read or write any canvas.

## Suggested Action

Check the `Origin` header against an allowlist from configuration, and refuse other origins. Pair it with the sign-in check in 0000005-human-auth.

## Why Deferred

Roadmap row 0000005-human-auth owns access control. The Compose ports bind to 127.0.0.1 until then.
