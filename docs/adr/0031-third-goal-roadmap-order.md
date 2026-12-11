---
title: "ADR 0031: Third goal roadmap order"
summary: "The agent promotes the five backlog entries of the third goal to roadmap rows, with the pack fix first and voice last."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0031 - Third goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-11T00:12:03Z

## Context

The human set a third goal on 2026-12-11: clear the open backlog again, including proximity chat from the human's experiment. The backlog holds 0000021 to 0000025. The roadmap held no `planned` row.

## Decision

- Each backlog entry becomes one roadmap row, and keeps its backlog id as the feature id.
- 0000021 runs first. Every later merge uses `branch-reset.mjs`.
- 0000022 runs second. Every later PR pays the Performance gate time.
- 0000023 runs third. It is a small agent fix with no new data.
- 0000024 runs fourth. It adds owned chat data and needs the most design.
- 0000025 runs last. Voice needs WebRTC, which the north-star stack does not list. The run takes the north-star conflict stop at its start unless the human has settled the stack first.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Proximity chat first | The human's main interest lands first | Every chat PR pays the slower gate and the reset workaround | The CI fixes speed up every later run |
| Leave voice off the roadmap | No planned stop | The human asked for every item | The goal covers all entries |
| One feature for text chat and voice | One proximity design | Voice blocks on a stack decision | Text chat does not need WebRTC |

## Consequences

**Positive:**
- Later runs merge on a faster gate with a reliable branch reset.

**Negative:**
- The loop stops at row 22 until the human decides on WebRTC.

## Related ADRs

- ADR-0026 - related-to
- ADR-0027 - related-to
- ADR-0023 - related-to

## Revision

**Date:** 2026-12-11
**Feature:** 0000021-branch-reset-push

The human added WebRTC to the north-star stack. Row 22 no longer needs the north-star conflict stop.
