---
title: "Backlog Entry: 0000133 - REST access recheck before a write"
summary: "REST access recheck before a write, from the security scan of 2026-12-19."
status: "open"
priority: "medium"
theme: "access-control"
---
# Backlog Entry: 0000133 - REST access recheck before a write

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

The REST routes check the caller and their role before they read the request body. No route checks again before the write. If an owner removes a member, lowers their role, or revokes an agent token while a body is still arriving, the write still lands. The code sets no request timeout, so the Node default applies. See `run` and `roleOf` in `src/sync-server/src/canvasApi.ts`, and the owner routes in `src/sync-server/src/api.ts`. The document sync and event stream paths already follow access changes.

A code reading found this. No test has reproduced it.

## Suggested Action

Check access again after the body arrives and before the write. Answer 401 or 403 as the first check does. Cover a removed member, a lowered role, and a revoked token with tests.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
