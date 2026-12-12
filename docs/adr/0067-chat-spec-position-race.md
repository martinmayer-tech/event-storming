---
title: "ADR 0067: Chat spec position race"
summary: "The chat and voice specs wait for Reset view to turn on before they pan, so every pan key reaches a running scene."
status: "proposed"
component: "e2e"
version: "0.24.1"
---
# ADR-0067 - Chat spec position race

**Feature:** 0000051-chat-spec-position-race
**Decided by:** agent
**Date:** 2026-12-12T07:43:31Z

## Context

The chat and voice specs move Carol far away with 6 Shift+ArrowRight presses. They press once **Add sticky** shows. The PixiJS scene starts later, after an async `init`. Until then the Canvas view has no controls and drops each key. Carol then stays at the origin, near Alice, and the chat spec failed at random.

## Decision

- `open` in both specs waits until **Reset view** turns on.
- `ZoomControls` turns that button on only once the scene controls exist.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Wait for the canvas element | No dependence on zoom controls | The element lands before the controls state, so a key can still drop | Leaves a smaller race |
| Queue keys in the app until the scene starts | Fixes the drop for people too | A person sees nothing move, so a queued pan surprises them | Changes app behaviour for a test |
| Retry the pan until a chat check passes | No new wait | Hides a real proximity fault behind retries | The spec should meet one known state |

## Consequences

- A failed proximity spec means chat or voice failed, not the pan.
- Each spec waits a little longer before it pans.
- The e2e version stays at 0.24.1, because no shipped code changes.

## Related ADRs

- ADR-0035 - related-to
- ADR-0036 - related-to
