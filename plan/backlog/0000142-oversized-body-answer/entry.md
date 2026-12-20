---
title: "Backlog Entry: 0000142 - Answer to an oversized upload"
summary: "Answer to an oversized upload, from the open items of the tenth goal."
status: "open"
priority: "medium"
theme: "reliability"
---
# Backlog Entry: 0000142 - Answer to an oversized upload

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The server refuses a body over its cap before the client finishes the upload, and closes the socket with unread data. The client can then see a write error in place of the 400 answer. `canvas-api.test.ts` shows this on macOS, in the case of an import over 5 MiB. A body sent in chunks takes a second path in `src/sync-server/src/api.ts` that can destroy the socket before any answer.

## Suggested Action

Read and drop the rest of the upload for a bounded time and size, then close. Test both a declared length and a chunked body.

## Why Deferred

The tenth goal did not cover it. The human set the fix as part of the eleventh goal.
