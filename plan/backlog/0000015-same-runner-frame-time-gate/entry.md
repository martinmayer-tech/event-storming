---
title: "Backlog Entry: 0000015 - Same-runner frame-time gate"
summary: "The frame-time gate compares one runner against a fixed baseline from another runner."
status: "open"
priority: "medium"
theme: "ci"
---
# Backlog Entry: 0000015 - Same-runner frame-time gate

**Source feature:** 0000004-persistence-export

**Source phase:** P4

**Deferral source:** discovered mid-flight

**Date filed:** 2026-12-09

---

## Problem

The Performance gate failed PR 5 at a frame-time ratio of 1.158 with no code change. That runner's calibration read 141.1 ms. Earlier runners read 95.0 to 128.2 ms. A rerun of the same commit passed at 0.872. The gate compares each run with a fixed baseline in `src/e2e/perf/ci-baseline.json`, so a slow runner fails a good build.

## Suggested Action

Build `origin/main` and the PR head on the same runner. Interleave their frame-time runs, and gate on the ratio between them. Keep the fixed baseline as a record only.

## Why Deferred

Main stays green and a rerun cleared the failure. Promote this entry to a roadmap row if the gate fails a good build again.
