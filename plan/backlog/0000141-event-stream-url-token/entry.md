---
title: "Backlog Entry: 0000141 - Event stream token outside the URL"
summary: "Event stream token outside the URL, from the security scan of 2026-12-19."
status: "open"
priority: "low"
theme: "credentials"
---
# Backlog Entry: 0000141 - Event stream token outside the URL

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

The event stream accepts an access token in the `token` query parameter (`src/sync-server/src/events.ts`). Proxies and access logs can record URLs. The sync-server risk register accepts this as SS-R17.

A code reading found this. No test has reproduced it.

## Suggested Action

Check which clients use the parameter. Then drop it in favour of the `Authorization` header, or replace it with a short-lived single-use ticket.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
