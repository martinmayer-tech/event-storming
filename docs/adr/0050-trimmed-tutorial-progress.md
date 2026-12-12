---
title: "ADR 0050: Trimmed tutorial progress on large canvases"
summary: "A progress record over 256 KiB goes to the server without its start stickies, and the panel takes a fresh start on resume."
status: "accepted"
component: "canvas-web"
version: "0.23.2"
---
# ADR-0050 - Trimmed tutorial progress on large canvases

**Feature:** 0000036-tutorial-progress-snapshot-size
**Decided by:** agent
**Date:** 2026-12-12T03:25:13Z

## Context

The start snapshot holds every sticky on the canvas, at about 106 bytes each (ADR-0038). The server caps a progress body at 256 KiB (ADR-0045). A canvas of about 2,470 stickies or more passes the cap. Each save then fails with 400 `body-too-large`, and the writer drops the error. An import may hold 10,000 stickies.

## Decision

- When a record passes 262,144 bytes, the writer sends `start` as `{phase, stickies: [], trimmed: true}`. The step id, events, and heard state stay.
- The browser copy keeps the full start.
- The pull keeps the browser start when a trimmed server record names the same step.
- When the panel opens on a trimmed start, it takes a fresh snapshot as the start and saves it.
- The record keeps version 3. The server stores the optional flag as sent.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Raise the server cap to 2 MiB | No client change | 8 times the write size per call | It moves the limit and keeps the failure past it |
| A compact snapshot format | Keeps the start across browsers | 10,000 sticky ids alone take about 390 KiB | It still fails at the import cap |
| Store only the stickies the step reads | Smaller records | A new-sticky step still needs every id of its kind | Same failure on a large board of one kind |

## Consequences

**Positive:**
- The step follows the person on any canvas up to the import cap.

**Negative:**
- In another browser, a trimmed step counts canvas changes from when the panel opens, not from when the step began.

## Related ADRs

- ADR-0038 - related-to
- ADR-0045 - related-to
