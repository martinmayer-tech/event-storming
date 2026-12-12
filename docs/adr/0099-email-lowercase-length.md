---
title: "ADR 0099: Email lowercase length"
summary: "The server checks an email's 254-character limit after lower-casing it."
status: "accepted"
component: "sync-server"
version: "0.18.13"
---
# ADR-0099 - Email lowercase length

**Feature:** 0000083-email-lowercase-length
**Decided by:** agent
**Date:** 2026-12-12T21:08:27Z

## Context

PostgreSQL holds emails of at most 254 characters. The invite route and `verifiedEmail` checked the length, then lower-cased the email. U+0130 lower-cases to 2 characters, so a 253-character email became 263. PostgreSQL refused the row. The invite got 500. A member with such a verified email could not open any canvas.

## Decision

- The invite route and `verifiedEmail` lower-case first, then check 254 UTF-16 code units.
- An invite email over the limit gets 400 `invalid-email`.
- A verified email over the limit counts as none, as ADR-0085 sets.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Widen the email column | Keeps every email | Needs a schema change for no real address | Too wide for the defect |
| Truncate the email | Always stores something | Stores a wrong address | Breaks invite matching |

## Consequences

- No email length causes a 500 or blocks a sign-in.
- The memory store and PostgreSQL apply one rule.
- sync-server moves to 0.18.13.

## Related ADRs

- ADR-0085 - related-to
- ADR-0014 - related-to
