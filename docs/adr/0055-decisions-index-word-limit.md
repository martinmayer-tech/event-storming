---
title: "ADR 0055: Decisions index word limit"
summary: "The decisions index word limit rises from 400 to 800, because the index gains one row per ADR."
status: "proposed"
component: "docs"
version: "0.18.2"
---
# ADR-0055 - Decisions index word limit

**Feature:** 0000040-chat-store-pruning
**Decided by:** agent
**Date:** 2026-12-12T04:35:16Z

## Context

`docs/decisions-index.md` lists every ADR, one row each. Its manifest capped it at 400 words. Runs 0000038 and 0000039 trimmed the status key to fit new rows. With ADR-0054 the index reached 405 words, and the status key has no more words to give.

## Decision

- The manifest limit for `docs/decisions-index.md` rises to 800 words.
- The index keeps one row per ADR, with no prose beyond the status key.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Trim each new row's title | No limit change | Titles stop matching the ADRs | The index must name each ADR plainly |
| Split old ADRs into a second index | Each file stays short | Two places to look | One list serves readers better |
| Drop the limit | No further changes | Nothing flags a bloated index | A limit still catches prose creep |

## Consequences

**Positive:**
- About 80 more ADRs fit before the limit binds again.

**Negative:**
- The limit grows with the list, so it checks prose creep less tightly.

## Related ADRs

- ADR-0054 - related-to
