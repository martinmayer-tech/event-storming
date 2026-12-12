---
title: "ADR 0081: NUL in stored text"
summary: "History excerpts swap U+0000 for U+FFFD, and a progress body with U+0000 fails validation."
status: "proposed"
component: "sync-server"
version: "0.18.6"
---
# ADR-0081 - NUL in stored text

**Feature:** 0000065-nul-text-refused
**Decided by:** agent
**Date:** 2026-12-12T15:54:48Z

## Context

PostgreSQL text and jsonb refuse U+0000. The sticky text check bounds the length only, so a sticky can hold one. Its history entries then fail to store, and the server only logs `history-write-failed`. A progress body with U+0000 passes its shape check, then the insert fails and the route answers 500.

## Decision

- `excerptOf` swaps each U+0000 for U+FFFD after the 80 code point cut.
- `isProgressRecord` refuses a body with U+0000 in any string or key, so the route answers 400 `invalid-body`.
- `isProgressRecord` also refuses a body nested 32 levels or more. Before, such a body overflowed the stack in `JSON.stringify` and the route answered 500.
- A new PostgreSQL text column that takes client text follows the same rule: swap or refuse U+0000 before the write.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Refuse U+0000 in sticky text | One rule at the source | The browser writes text through Yjs, so a refusal breaks typing and older canvases | Breaks live editing |
| Store excerpts as bytea | Keeps every character | A destructive schema change, and readers need a decode | Needs human approval for little gain |
| Swap U+0000 in the progress body | No refusal | Changes a record that canvas-web owns | The client never sends one, so a refusal costs nothing |

## Consequences

- Every sticky gets its history entries.
- A hand-written progress body with U+0000 gets 400, not 500.
- sync-server moves to 0.18.6.

## Related ADRs

- ADR-0044 - related-to
- ADR-0045 - related-to
