---
title: "Backlog Entry: 0000144 - Live edit rate limit"
summary: "Live edit rate limit, from the open items of the tenth goal."
status: "open"
priority: "medium"
theme: "limits"
---
# Backlog Entry: 0000144 - Live edit rate limit

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The live sync socket has a cap on message size and none on message rate. The tenth goal report lists this as an open item.

## Suggested Action

Slow a fast sender down and keep each edit, because a dropped Yjs update blocks every later one. Pause the socket so waiting messages cannot fill memory.

## Why Deferred

The tenth goal did not cover it. The human set the fix as part of the eleventh goal.
