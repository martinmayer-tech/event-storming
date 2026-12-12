---
title: "ADR 0042: Fifth goal roadmap order"
summary: "The agent orders the four fifth-goal rows so each stored format changes once."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0042 - Fifth goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-12T00:32:01Z

## Context

The human set a fifth goal on 2026-12-12: deliver the four candidates from the fourth goal report. The roadmap held no `planned` row. Two candidates change where and how the app stores tutorial progress. One moves it from the browser to the sync server.

## Decision

- 0000030 runs first. It changes only the voice step check in `canvas-web`, so it ships a visible outcome with the least risk.
- 0000031 runs second. It adds the current step's actions to the stored progress in localStorage.
- 0000032 runs third. The sync server then stores the progress record that 0000031 defines, so the server schema changes once.
- 0000033 runs last. It changes deployment settings for coturn and touches no tutorial code.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Server progress before reload events | Moves storage sooner | The server record would change again in 0000031 | Two schema changes instead of one |
| One row for both progress changes | One stored format change | One large PR across two components | Thin slices ship a visible outcome each |
| Production voice relay first | Unblocks shared deployments sooner | No tutorial row depends on it | The tutorial rows build on each other |

## Consequences

**Positive:**
- Each row ships a usable change, and the progress format changes in one known order.

**Negative:**
- Progress stays in one browser until 0000032 ships.

## Related ADRs

- ADR-0037 - related-to
- ADR-0038 - related-to
- ADR-0041 - related-to
