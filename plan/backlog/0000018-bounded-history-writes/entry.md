---
title: "Backlog Entry: 0000018 - Bounded history writes"
summary: "The history write queue has no bound under drag load or a large import."
status: "open"
priority: "medium"
theme: "performance"
---
# Backlog Entry: 0000018 - Bounded history writes

**Source feature:** 0000009-presence-history

**Source phase:** P3

**Deferral source:** security finding S-003

**Date filed:** 2026-12-10

---

## Problem

The history recorder chains one write per transaction for each canvas, with no cap on the queue. A drag emits one transaction per frame, and each merge costs one database update. Each add or delete also runs the cap delete over the index. If PostgreSQL falls behind, memory and push lag grow without limit.

## Suggested Action

- Coalesce pending merges for one actor and sticky in memory before the write.
- Cap the queue per canvas, and log `history-dropped` past the cap.
- Run the cap delete every 100 inserts, not on each insert.

## Why Deferred

Verification measured a history push p95 of 228.92 ms, well inside the 2 s target. The risk needs many editors or a large import against a slow database. Promote this entry before a release for large workshops.
