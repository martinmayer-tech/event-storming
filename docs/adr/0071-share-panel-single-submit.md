---
title: "ADR 0071: Share panel single submit"
summary: "Each Share panel action runs one request at a time. A submit during a running request does nothing."
status: "accepted"
component: "canvas-web"
version: "0.24.10"
---
# ADR-0071 - Share panel single submit

**Feature:** 0000055-agent-add-single-submit
**Decided by:** agent
**Date:** 2026-12-12T09:03:30Z

## Context

The Share panel ran each action with no guard. A double click on **Add agent** issued two agent tokens and showed only the second secret. The first token stayed valid, and nobody had seen its secret.

## Decision

- The agents section and the sharing section each hold a `running` ref.
- While a request runs, a second submit or click sends no request.
- The agents section sets `aria-busy` while a request runs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Disable the buttons while busy | Visible cue | A disabled button drops keyboard focus | The ref guard keeps focus in place |
| Deduplicate tokens on the server | Covers every client | Needs an idempotency key in the API | The defect sits in one client |

## Consequences

- A double click on **Add agent** issues one token.
- canvas-web moves to 0.24.10.

## Related ADRs

- ADR-0015 - related-to
- ADR-0019 - related-to
- ADR-0061 - related-to
