---
title: "Backlog Entry: 0000134 - Awareness message limits"
summary: "Awareness message limits, from the security scan of 2026-12-19."
status: "open"
priority: "medium"
theme: "abuse-limits"
---
# Backlog Entry: 0000134 - Awareness message limits

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

The sync server accepts awareness state of any shape, up to the 16 MiB message cap. Hocuspocus relays it to every connection on the canvas. Viewers can send it too. `createSyncServer` in `src/sync-server/src/index.ts` sets no awareness hook. The browser uses awareness for its `heartbeat` field only (ADR-0016).

A code reading found this. No test has reproduced it.

## Suggested Action

Accept only the small `heartbeat` state, and limit the rate per connection. Keep the echo that holds an idle link open.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.
