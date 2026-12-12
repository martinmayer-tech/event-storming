---
title: "ADR 0053: Chat length counter"
summary: "The chat field counts code points against the 500 limit, marks an over-long draft invalid, and sets no maxLength."
status: "accepted"
component: "canvas-web"
version: "0.23.3"
---
# ADR-0053 - Chat length counter

**Feature:** 0000039-chat-length-counter
**Decided by:** agent
**Date:** 2026-12-12T04:17:16Z

## Context

A chat message holds at most 500 code points after a trim (ADR-0035). The chat field shows no length, so a person learns of the limit only on Send. The error then shows in an alert with no link to the field. A browser `maxLength` counts UTF-16 code units, so an emoji counts as 2.

## Decision

- A counter under the field shows "N characters left", counted in code points of the trimmed draft.
- Past the limit, it reads "N characters over", and the field sets `aria-invalid`.
- The field's `aria-describedby` names the note, the counter, and any error.
- The field sets no `maxLength`, and Send keeps its check.
- The counter sits outside a live region.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `maxLength={500}` | The field stops input at once | Counts code units, so it refuses a valid message of 300 emoji. It also cuts a paste without notice. | It disagrees with the server limit |
| Disable Send past the limit | No failed send | A disabled button gives no reason | The counter and the error give the reason |
| Announce the counter in a live region | A screen reader hears each change | One announcement per key press | The field's description reads it on focus |

## Consequences

**Positive:**
- A person sees the limit before Send, in the same units the server uses.

**Negative:**
- The field still accepts text past the limit.

## Related ADRs

- ADR-0035 - related-to
- ADR-0025 - related-to
