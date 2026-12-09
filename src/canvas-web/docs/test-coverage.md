---
title: "Test Coverage: Canvas Web"
summary: "The tests that cover the canvas page."
status: "active"
version: "0.5.0"
---
# Test Coverage - Canvas Web

**Component:** canvas-web
**Suites:** Vitest with jsdom and Testing Library

| File | Tests |
|------|-------|
| `src/canvas-web/test/auth.test.tsx` | 7 |
| `src/canvas-web/test/canvas-json-controls.test.tsx` | 8 |
| `src/canvas-web/test/canvas-page.test.tsx` | 8 |
| `src/canvas-web/test/drag-handler.test.ts` | 5 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | 10 |
| `src/canvas-web/test/palette-legend.test.tsx` | 4 |
| `src/canvas-web/test/scene-culling.test.ts` | 4 |
| `src/canvas-web/test/session-access.test.ts` | 4 |
| `src/canvas-web/test/share-panel.test.tsx` | 8 |
| `src/canvas-web/test/sticky-styles.test.ts` | 3 |
| `src/canvas-web/test/viewport.test.ts` | 7 |
| `src/canvas-web/test/zoom-controls.test.tsx` | 4 |
| Total | 72 |

No unit test calls Keycloak or the sync server. `auth.test.tsx` stubs `IdentityClient`, and `share-panel.test.tsx` stubs `fetch`.

## Counts

| Kind | Cases |
|------|-------|
| Unit | 72 |
| Integration | 0 |
| End-to-end | 16 in `src/e2e`, shared with `sync-server` |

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
| REQ-003 button names | unit | Each item names its sticky in its "Edit" and "Delete" buttons |
| REQ-003 form values | unit | The edit form starts with the text, kind, X, and Y of the sticky |
| REQ-003 AC-1 | unit | Save writes text, kind, and position, closes the form, and returns focus to "Edit" |
| REQ-003 changed fields | unit | Save writes only the fields changed since the form opened, so a remote text change stays |
| REQ-003 Cancel | unit | Cancel closes the form, writes nothing, and returns focus to "Edit" |
| REQ-003 Save disabled | unit | Save stays disabled while X or Y holds no finite number |
| REQ-003 text cap | unit | The Text field caps input at 500 characters |
| REQ-003 remote delete | unit | The form closes when another client deletes its sticky |
| REQ-003 AC-3 | unit | Delete removes the sticky and moves focus to the next item's "Edit" button |
| REQ-003 last delete | unit | Deleting the last item moves focus to the "Sticky text" box |
| REQ-003 AC-2 | unit | A drag through three points records one document update and ends at (300, 200) |
| REQ-003 grab offset | unit | A move keeps the grab offset and writes nothing |
| REQ-003 gone sticky | unit | A drag whose sticky no longer exists writes nothing |
| REQ-003 idle pointer | unit | Pointer moves and ups with no drag write nothing |
| REQ-003 double up | unit | A second pointer up after a drag writes nothing more |
| REQ-003 export | unit | Export JSON downloads `{canvasId}.json` that holds the stickies |
| REQ-004 import | unit | Import adds stickies and reports "Imported 2 stickies. Skipped 0." |
| REQ-004 repeat | unit | A repeat import reports the skipped count |
| REQ-004 singular | unit | One sticky reads "sticky", not "stickies" |
| REQ-004 invalid | unit | Invalid JSON shows an alert and leaves the document unchanged |
| REQ-004 message reset | unit | A new attempt clears the previous message |
| REQ-004 size cap | unit | A file over 5 MB fails without a read |
| REQ-003 keyboard | unit | The buttons work from the keyboard |
| Viewport, culling, and zoom | unit | The 15 cases in `viewport.test.ts`, `scene-culling.test.ts`, and `zoom-controls.test.tsx`, plus the disabled zoom buttons on the canvas page (row 3) |
| REQ-001 AC-1 (0000005) | unit | A visitor with no session, or with an expired token, goes to the identity provider. The callback returns to the canvas. |
| REQ-001 return path | unit | `safeReturnPath` refuses a path that leaves the site |
| REQ-001 failed callback | unit | A failed callback throws `SignInError` |
| REQ-001 AC-2 (0000005) | unit | The user menu shows the username, and "Sign out" signs out |
| REQ-001 AC-3 (0000005) | unit | After a silent renewal, `getAccessToken` returns the renewed token |
| REQ-003 AC-2 (0000005) | unit | The page shows the access message for `forbidden` and hides the canvas |
| REQ-003 reasons | unit | `accessFromFailure` names a known reason and maps any other reason to `unknown` |
| REQ-005 scope | unit | `accessFromScope` grants write access for `read-write` and read-only access for `readonly` |
| REQ-005 AC-2 | unit | A viewer sees "View only", no add form, no "Edit", "Delete", or "Import JSON", and keeps "Export JSON" |
| REQ-005 editor | unit | An editor keeps every edit control |
| REQ-004 API client | unit | The client sends the bearer token, encodes the email in the path, sends the role, and raises `ShareApiError` with the status |
| REQ-004 AC-1 (0000005) | unit | The owner invites an email with a role |
| REQ-004 AC-2 (0000005) | unit | The owner removes a member, and the panel offers no removal of the owner |
| REQ-004 withdraw | unit | The owner withdraws a pending invite |
| REQ-004 editor view | unit | An editor sees the members without controls |
| REQ-004 refusal | unit | A refused invite shows an alert |
| E2E 0000005 | end-to-end | `src/e2e/tests/access.spec.ts` covers sign-in, sign-out, a refused non-member, an invited editor, removal, and a viewer through Keycloak |
| E2E REQ-003 and REQ-004 | end-to-end | `src/e2e/tests/json-exchange.spec.ts` exports from one canvas and imports into another, with two browsers |
| E2E AC-1 and AC-2 | end-to-end | Two browsers on one canvas see each other's stickies, the first within 1 s |

## Gaps

- jsdom has no WebGL, so the unit suite replaces `StickyScene` with a stub.
- No test asserts what PixiJS draws. The end-to-end suite asserts through the DOM list. A screenshot checked the kind shapes once, at the end of REQ-002.
- No automated test drives the PixiJS pointer events (R-002). The unit suite drives `dragHandler.ts`. A manual Playwright run at the end of REQ-003 dragged a sticky with the mouse. The client sent one WebSocket frame, on pointer up. The second client read (300, 200) in its edit form.
- The list tests read each item's `.sticky-label`, since the whole item text also holds "Edit" and "Delete".
- Only the end-to-end suite covers `connectCanvas`, `createOidcClient`, and the routes in `src/main.tsx`.
- No automated test runs a real silent renewal in the browser. The unit test stubs the renewal event.
