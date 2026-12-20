---
title: "Backlog Entry: 0000143 - Stable database and order tests"
summary: "Stable database and order tests, from the open items of the tenth goal."
status: "open"
priority: "medium"
theme: "tests"
---
# Backlog Entry: 0000143 - Stable database and order tests

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

`phase-notes-api.test.ts` expects creation order, but two stickies made in the same millisecond sort by random id. `update-check.test.ts` and other database suites reach the 10 s hook limit. Measured on 2026-12-20, the Docker VM had no free swap and paused every container for up to 4.4 s at a time. Disk sync was not the cause, because a database with `fsync=off` paused as much.

## Suggested Action

Compare stickies without relying on a tie. Drop the test tables in one statement, and give hooks and tests a limit that survives several pauses. Check other tests for the same tie.

## Why Deferred

The tenth goal did not cover it. The human set the fix as part of the eleventh goal.
