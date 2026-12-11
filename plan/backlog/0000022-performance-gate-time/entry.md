---
title: "Backlog Entry: 0000022 - Performance gate time"
summary: "The Performance gate job grew from 4 min 42 s to 7 min 5 s per PR after the same-runner comparison."
status: "open"
priority: "medium"
theme: "ci"
---
# Backlog Entry: 0000022 - Performance gate time

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-11

---

## Problem

Since 0000015 (ADR-0027), the Performance gate installs and builds the base commit, then runs 9 head and 9 base frame-time runs. The job took 7 min 5 s on PR #15, against 4 min 42 s before. Every PR pays this cost.

## Suggested Action

Measure where the job spends its time. Cut it, for example by caching the base build, sharing the install, or running fewer paired runs while the ratio stays stable.

## Why Deferred

Filed when the human set the backlog goal on 2026-12-11.
