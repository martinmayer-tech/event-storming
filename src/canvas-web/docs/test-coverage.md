---
title: "Test Coverage: Canvas Web"
summary: "The tests that cover the canvas page."
status: "active"
version: "0.1.0"
---
# Test Coverage - Canvas Web

**Component:** canvas-web
**Suite:** `src/canvas-web/test/canvas-page.test.tsx` (Vitest with jsdom and Testing Library)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 4 |
| Integration | 0 |
| End-to-end | 1, shared with `sync-server` |

## Cases

| Case | Kind | Covers |
|------|------|--------|
| AC-1 | unit | An empty canvas shows no stickies in the list |
| AC-2 | unit | The facilitator adds a sticky with the typed text |
| AC-3 | unit | The status line follows the connection status |
| Remote sticky | unit | A sticky from another collaborator appears in the list |
| E2E AC-1 and AC-2 | end-to-end | Two browsers on one canvas see each other's stickies, the first within 1 s |

## Gaps

- jsdom has no WebGL, so the unit suite replaces `StickyScene` with a stub.
- No test asserts what PixiJS draws. The end-to-end suite asserts through the DOM list.
- Only the end-to-end suite covers `connectCanvas` and the routes in `src/main.tsx`.
