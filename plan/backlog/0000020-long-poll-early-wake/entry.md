---
title: "Backlog Entry: 0000020 - Long poll wakes before waitMs"
summary: "The get_changes long poll can return about 0.1 ms before waitMs, so a test fails 1 run in 3."
status: "open"
priority: "medium"
theme: "ci"
---
# Backlog Entry: 0000020 - Long poll wakes before waitMs

**Source feature:** 0000018-bounded-history-writes

**Source phase:** P2

**Deferral source:** discovered mid-flight

**Date filed:** 2026-12-10

---

## Problem

`src/agent-mcp/test/changes-tool.test.ts:83` expects the quiet long poll to take at least 300 ms. One full suite run measured 299.87 ms. Three more runs of the package gave 1 fail and 2 passes.

`wait` in `src/agent-mcp/src/changeFeed.ts:241` ends on one `setTimeout`. A Node timer can fire a fraction of a millisecond before `performance.now()` reaches the deadline. The tool then returns before `waitMs`, and CI can fail on any PR.

## Suggested Action

- Store a deadline from `performance.now()` in `wait`. If the timer fires early, arm it again for the rest.
- Keep the test bound at 300 ms, so it checks the waitMs contract.

## Why Deferred

The fix lies in `agent-mcp`, outside the 0000018 design. Main stays green so far.
