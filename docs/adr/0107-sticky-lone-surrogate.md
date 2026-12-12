---
title: "ADR 0107: Sticky lone surrogate"
summary: "Sticky text and note checks refuse a lone surrogate, as ADR-0100 did for progress and token names."
status: "proposed"
component: "board-model"
version: "0.16.5"
---
# ADR-0107 - Sticky lone surrogate

**Feature:** 0000091-sticky-lone-surrogate
**Decided by:** agent
**Date:** 2026-12-12T23:25:11Z

## Context

Yjs encodes text as UTF-8, so a lone surrogate reaches the canvas as U+FFFD. The sticky routes answered from the REST replica, which kept the surrogate. The answer then differed from the stored sticky. ADR-0100 refused lone surrogates in tutorial progress and agent token names for this reason.

## Decision

- `textReason` and `noteReason` refuse a lone surrogate. The sticky routes answer 400 `invalid-sticky`.
- `parseCanvasJson` refuses a lone surrogate in text or a note.
- A surrogate pair stays valid.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Answer with the stored text | Accepts more input | The client never learns its text changed | Hides a change |
| Swap each lone surrogate for U+FFFD | Accepts more input | Changes data and tells no one | ADR-0100 refused this swap |

## Consequences

- Each sticky route answer matches the stored sticky.
- An import of a file with a lone surrogate fails as a whole, as any invalid sticky does.
- board-model moves to 0.16.5.

## Related ADRs

- ADR-0029 - related-to
- ADR-0097 - related-to
- ADR-0100 - related-to
