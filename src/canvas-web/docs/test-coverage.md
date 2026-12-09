---
title: "Test Coverage: Canvas Web"
summary: "The tests that cover the canvas page."
status: "active"
version: "0.2.0"
---
# Test Coverage - Canvas Web

**Component:** canvas-web
**Suites:** Vitest with jsdom and Testing Library

- `src/canvas-web/test/canvas-page.test.tsx`
- `src/canvas-web/test/palette-legend.test.tsx`
- `src/canvas-web/test/sticky-styles.test.ts`

## Counts

| Kind | Cases |
|------|-------|
| Unit | 11 |
| Integration | 0 |
| End-to-end | 1, shared with `sync-server` |

## Cases

| Case | Kind | Covers |
|------|------|--------|
| REQ-003 AC-1 (0000001) | unit | An empty canvas shows no stickies in the list |
| REQ-003 AC-2 (0000001) | unit | The facilitator adds a sticky with the typed text. The item reads "Domain event: Order placed". |
| REQ-003 AC-3 (0000001) | unit | The status line follows the connection status |
| Remote sticky | unit | A sticky from another collaborator appears in the list |
| REQ-002 AC-1 | unit | The palette sets the kind of the added sticky |
| REQ-002 AC-2 legend | unit | The legend names the eight kinds in legend order |
| REQ-002 AC-2 palette | unit | The palette lists the eight names and starts on "Domain event" |
| REQ-002 unknown kind | unit | A stored kind outside the eight ids shows as a domain event |
| REQ-002 AC-3 styles | unit | Each name, fill, size, and rotation matches ADR-0006 |
| REQ-002 AC-3 contrast | unit | `#1a1a1a` reaches 4.5:1 or more on each fill, computed from the hex values |
| REQ-002 style fallback | unit | `styleForKind` returns the domain-event style for any other value |
| E2E AC-1 and AC-2 | end-to-end | Two browsers on one canvas see each other's stickies, the first within 1 s |

## Gaps

- jsdom has no WebGL, so the unit suite replaces `StickyScene` with a stub.
- No test asserts what PixiJS draws. The end-to-end suite asserts through the DOM list. A screenshot checked the kind shapes once, at the end of REQ-002.
- Only the end-to-end suite covers `connectCanvas` and the routes in `src/main.tsx`.
