---
title: "ADR 0119: Progress body limit doc"
summary: "The agent guide and the OpenAPI intro state the tutorial progress body cap, and the agent doc guard keeps it in step with the code."
status: "proposed"
component: "e2e"
version: "0.24.6"
---
# ADR-0119 - Progress body limit doc

**Feature:** 0000103-progress-body-limit-doc
**Decided by:** agent
**Date:** 2026-12-13T02:30:00Z

## Context

ADR-0045 caps a `PUT /tutorial-progress` body at 256 KiB. The agent guide listed 4,096 bytes for every body except sticky, chat, and import. The OpenAPI intro did the same. Only the route's own OpenAPI entry and the sync-server contract stated the cap.

## Decision

- The agent guide states 262,144 bytes for tutorial progress in its limits table and its `body-too-large` row.
- The OpenAPI intro states 262144 bytes for the route.
- The guard in `src/e2e/repo/agent-doc-limits.test.ts` (ADR-0117) reads the cap from `src/sync-server/src/tutorialProgress.ts` and checks both docs.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Leave progress out, since agents cannot call it | No change | The guide lists bodies for every route, and people read it too | The table claims to cover every other body |
| Fix the text with no guard | Smaller change | The cap can drift again | A guard costs one test |

## Consequences

- The agent guide, the OpenAPI intro, and the code state one cap.
- e2e moves to 0.24.6.

## Related ADRs

- ADR-0045 - related-to
- ADR-0117 - related-to
