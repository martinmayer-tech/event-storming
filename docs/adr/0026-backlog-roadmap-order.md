---
title: "ADR 0026: Backlog roadmap order"
summary: "The agent promotes the three open backlog entries to roadmap rows, with the frame-time gate first."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0026 - Backlog roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-10T21:43:49Z

## Context

The human extended the north star on 2026-12-10. The new goal clears the open backlog: 0000015, 0000018, and 0000019. The roadmap held no `planned` row.

## Decision

- Each backlog entry becomes one roadmap row, and keeps its backlog id as the feature id.
- 0000015 runs first. A flaky Performance gate can fail the PRs of the other two features.
- 0000018 runs second. It has medium priority and affects product behaviour.
- 0000019 runs last. It has low priority.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One feature for all three entries | One PR | Mixes CI, performance, and API changes in one review | Breaks the thin-slice rule from ADR-0001 |
| Order by id only | No judgement needed | Same order as chosen | Gives no reason. The chosen order states one. |
| 0000018 first | Product risk first | A flaky gate can block its merge | CI stability helps every later merge |

## Consequences

**Positive:**
- Each merge closes one backlog entry.
- The CI gate stabilises before the other merges.

**Negative:**
- Three PRs instead of one.
