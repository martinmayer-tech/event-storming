---
title: "ADR 0158: Eleventh goal roadmap order"
summary: "The agent repairs the tests first, then the edit limit and the two process rows, and rehearses production last."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0158 - Eleventh goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-20T03:05:30Z

## Context

The human set an eleventh goal on 2026-12-20. It fixes the open items of the tenth goal. The backlog holds one entry for each item.

## Decision

- Each backlog entry becomes one roadmap row and keeps its id.
- The two test rows run first, so every later row starts from a suite that passes.
- The production rehearsal runs last, so it exercises every other change.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Run the edit limit first | It carries the most risk | A test failure could hide its faults | A clean suite gives a clear signal |
| One row for all six | One CI run | A fault in one fix reverts them all | Each fix must ship and revert alone |

## Consequences

**Positive:**
- Each fix ships and reverts alone.

**Negative:**
- Six rows need six CI runs.
