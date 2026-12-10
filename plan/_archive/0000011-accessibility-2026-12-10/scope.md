---
title: "Scope - Accessibility"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.11.0"
---
# Scope - Accessibility

**Feature:** 0000011-accessibility
**Version:** 0.11.0

## In Scope

- A focusable region named "Canvas view" around the Pixi canvas. The canvas element stays `aria-hidden` (REQ-001).
- Arrow keys pan the focused view by 50 screen pixels, or 200 with Shift. "+" or "=", "-", and "0" zoom in, zoom out, and reset (REQ-001).
- A "Move" button per sticky in the Stickies list for editors and owners, with `aria-pressed` (REQ-002).
- Arrow keys nudge a sticky in move mode by 10 canvas pixels, or 50 with Shift, through `updateSticky` (REQ-002).
- A polite live region that reads the sticky kind, text, and position, never the note (REQ-002).
- Focus on the panel heading when Share, History, or Pain points opens. Escape closes the panel and returns focus to its toggle (REQ-003).
- Escape in the sticky edit form acts as "Cancel" (REQ-003).
- An `outline` per kind in `STICKY_STYLES`, drawn by the scene at every zoom and by the legend beside each name (REQ-004).
- `@axe-core/playwright` 4.14.1 as a development dependency of `src/e2e` only (REQ-005, ADR-0025).
- `src/e2e/tests/a11y.spec.ts` over 8 app page states with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa` (REQ-005).
- `src/e2e/tests/keyboard.spec.ts`, which drives every canvas action by keyboard in two browser contexts (REQ-005).

## Out of Scope

- The Keycloak sign-in page. The identity provider serves it, not this app.
- Screen reader support inside the Pixi canvas. The Stickies list stays the accessible view of the map.
- A user setting for key bindings.
- Focusable Pixi objects for each sticky.
- A kind glyph or an always-on label below 50% zoom.
- A schema, SQL, REST, event stream, or MCP change.

## Deferred

- Nothing deferred.
