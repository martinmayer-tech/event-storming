---
title: "Backlog Entry: 0000034 - MCP start timing flake"
summary: "A discovered-but-out-of-scope item deferred for pickup at a future discovery run."
status: "open"
priority: "medium"
theme: "ci-stability"
---
# Backlog Entry: 0000034 - MCP start timing flake

**Source feature:** 0000030-tutorial-voice-listener

**Source phase:** P4

**Deferral source:** discovered mid-flight

**Date filed:** 2026-12-12

---

## Problem

The CI job "Lint, types, and unit and integration tests" failed once on PR #31. `src/agent-mcp/test/config.test.ts:133` expects a missing-token start to exit within 2,000 ms. It took 2,023 ms. The test spawns `node --import tsx` on the source, so the time includes the `tsx` cold transform. The rerun passed. PR #31 changed no `agent-mcp` file.

## Suggested Action

Measure the exit time against the built bin, or start the clock after the module loads. The check then measures the start-up path that the 2 s criterion names. Keep the 2 s limit.

## Why Deferred

It is out of scope for the voice step row, and the fix needs its own decision about what the 2 s criterion measures.
