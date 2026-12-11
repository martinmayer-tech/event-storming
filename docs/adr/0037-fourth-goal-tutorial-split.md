---
title: "ADR 0037: Fourth goal tutorial split"
summary: "The agent splits the interactive tutorial goal into four roadmap rows: the engine first, then the EventStorming steps, collaboration, and proximity."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0037 - Fourth goal tutorial split

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-11T21:52:52Z

## Context

The human set a fourth goal on 2026-12-11: an interactive tutorial inside the app. It teaches an eventstorming.com session and the collaboration features. People learn by doing each step on a real canvas. The roadmap held no `planned` row.

## Decision

- 0000026 runs first. It ships the tutorial engine with the first EventStorming step, chaotic exploration. Each later row adds steps to it.
- 0000027 runs second. It adds the remaining EventStorming session steps in eventstorming.com order.
- 0000028 runs third. It teaches sharing, presence, and history.
- 0000029 runs last. It teaches proximity chat and voice, which need two participants or a fallback.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One feature for the whole tutorial | One design | One large PR with a high review and CI risk | Thin slices ship a visible outcome each |
| One row per collaboration feature | Smallest PRs | Five near-identical runs | Related features share setup |
| Static help pages | Fast to build | People do not learn by doing | The goal asks for steps on a real canvas |

## Consequences

**Positive:**
- Each row ships a usable tutorial section.

**Negative:**
- The engine design in 0000026 constrains later rows.

## Related ADRs

- ADR-0031 - related-to
