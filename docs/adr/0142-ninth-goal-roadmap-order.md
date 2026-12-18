---
title: "ADR 0142: Ninth goal roadmap order"
summary: "The agent runs the two tooling fixes first, then the code review over the areas left out."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0142 - Ninth goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-18T00:51:00Z

## Context

The human set a ninth goal on 2026-12-17. It closes the gaps left by the eighth goal.

## Decision

- 0000128 makes the clean-clone baseline install dependencies. It runs first, so later rows get a sound baseline.
- 0000129 checks the id counter against ids in use. It runs before the review, so review rows get fresh ids.
- The code review runs next as a read-only hunt pass with fresh subagents. It covers the areas the eighth goal named. Each confirmed finding becomes a roadmap row.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Review first | Finds defects sooner | Rows could take spent ids | The counter fix guards the review rows |
| One row per review area | Fixed scope up front | Empty rows when an area holds no defect | Rows follow confirmed findings, as in ADR-0135 |

## Consequences

**Positive:**
- Each fix ships and reverts alone.

**Negative:**
- The roadmap length is unknown until the review ends.
