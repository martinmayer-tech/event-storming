---
title: "Backlog Entry: 0000135 - Size and rate limits for signed-in users"
summary: "Size and rate limits for signed-in users, from the security scan of 2026-12-19."
status: "open"
priority: "medium"
theme: "abuse-limits"
---
# Backlog Entry: 0000135 - Size and rate limits for signed-in users

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

Chat and tutorial progress have rate limits. No other REST route does. No cap covers the size of a canvas or the number of canvases one person owns. Each REST write copies the whole document (`src/sync-server/src/canvasApi.ts`), so a large canvas slows every canvas on the same Node process. `src/sync-server/docs/scope.md` lists the missing token rate limit.

A code reading found this. No test has reproduced it.

## Suggested Action

Cap the canvas size and the canvases per owner, and limit REST calls per caller. Record the limits in an ADR and in `docs/agent-api.md`. Keep the limits clear of the 2,000-element and 20-person targets in the north star.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
