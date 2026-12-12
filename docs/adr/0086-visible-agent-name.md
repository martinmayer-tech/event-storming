---
title: "ADR 0086: Visible agent name"
summary: "An agent token name needs at least one visible character."
status: "accepted"
component: "sync-server"
version: "0.18.9"
---
# ADR-0086 - Visible agent name

**Feature:** 0000070-blank-agent-name
**Decided by:** agent
**Date:** 2026-12-12T17:22:12Z

## Context

`NAME_PATTERN` refused control characters only. The server issued a token for a name of only spaces or zero-width characters. Presence and chat then showed a blank name. History treats a name of only whitespace as absent and shows the ADR-0023 fallback, so the panels disagreed.

## Decision

- `checkInput` refuses a name with no visible character. The store answers `invalid-input`, and the route answers 400 `invalid-body`.
- Whitespace, separators, format characters, and combining marks do not count as visible.
- The Hangul fillers U+115F, U+1160, U+3164, and U+FFA0 and the blank Braille pattern U+2800 do not count either.
- The server keeps the name as sent. It trims nothing.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Trim the name and refuse an empty result | Matches the Share panel | `trim()` keeps zero-width characters | It misses the zero-width case |
| Show the fallback in presence and chat too | Covers stored blank names | Two names for one token across clients | The owner should choose a visible name |

## Consequences

- Every new token has a name each panel can show.
- Tokens already stored with a blank name keep working until they expire or the owner revokes them.
- sync-server moves to 0.18.9.

## Related ADRs

- ADR-0019 - related-to
- ADR-0023 - related-to
- ADR-0079 - related-to
