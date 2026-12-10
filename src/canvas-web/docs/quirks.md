---
title: "Quirks: Canvas Web"
summary: "Unusual behaviour in the canvas page and the reasons for it."
status: "active"
version: "0.7.0"
---
# Quirks - Canvas Web

**Component:** canvas-web

## Quirks

| ID | Quirk | Reason | Where |
|----|-------|--------|-------|
| Q-1 | When PixiJS fails to start, the scene stays empty, the zoom buttons stay disabled, and the DOM list remains the only view | WebGL can fail in headless or old browsers. The page logs a console warning and keeps working. | `src/StickyScene.tsx`, `src/ZoomControls.tsx` |
| Q-2 | The main JavaScript chunk holds over 500 kB, and Vite warns on build | `pixi.js` sits in the main bundle | `vite build` output |
| Q-3 | The form adds a sticky with empty text | `board-model` accepts 0 to 500 characters, and the page adds no extra check | `src/CanvasPage.tsx` |
| Q-4 | Two clients that add a sticky at the same moment can place both in one grid cell | Each client picks the cell from its own sticky count | `src/CanvasPage.tsx`, `nextPosition` |
| Q-5 | After a delete, the next added sticky can land on an existing one | The grid cell comes from the sticky count, which drops on delete | `src/CanvasPage.tsx`, `nextPosition` |
| Q-6 | The edit form keeps its draft when another client changes the sticky. Save overwrites a remote change only in the fields this collaborator changed. | Save sends only the fields changed since the form opened | `src/StickyEditForm.tsx` |
| Q-7 | A remote move of a sticky under drag shows only after pointer up, and the drag's end position then wins | The scene skips sync positions for the dragged node, so it does not jump under the pointer | `src/StickyScene.tsx`, `updateSticky` |
| Q-8 | A drag that ends at the stored position writes nothing | `updateSticky` in `board-model` skips unchanged fields | `src/dragHandler.ts` |
| Q-9 | Below 50% zoom, the page hides the kind name and the text of every sticky | Each sticky draws two text objects, and hiding them cuts most of the draw cost at low zoom (ADR-0008). Shapes keep their colour and size. | `src/sceneCulling.ts`, `LABEL_MIN_SCALE` |
| Q-10 | The view resets to 100% on reload, and each browser keeps its own view | The view stays local, so one collaborator never moves another's view (ADR-0008) | `src/StickyScene.tsx`, `DEFAULT_VIEWPORT` |
| Q-11 | The zoom readout has role `note`, not `status` | A `status` role on the readout would add a live region that announces every zoom change | `src/ZoomControls.tsx` |
| Q-12 | The import message adds a second `status` element, hidden until an import succeeds | The same line shows the counts, and the alert role shows failures. Tests filter by text. | `src/CanvasJsonControls.tsx` |
| Q-13 | With no local copy, the page offers no edit, import, or drag until the sync server answers. A local copy with a last known role of owner or editor allows edits at once. A viewer role, or no stored role, shows the copy read-only. | The page never offers an action the server may drop on a role it has not seen. The server checks the role again on reconnect. | `src/CanvasPage.tsx`, `src/session.ts`, `accessFromLastRole` |
| Q-14 | The page shows the **Share** panel to every member, with controls for the owner only | Any member may read the member list. The role comes from the list answer, not from the connection. | `src/SharePanel.tsx` |
| Q-15 | After a refusal other than `invalid-token`, the page stops reconnecting until a reload. After `invalid-token`, the page renews the token and authenticates again, up to 3 times in a row. A fourth refusal, or a renewal that fails while online, shows "Your sign-in has expired." | A refusal for membership or origin does not change on retry. A renewed token fixes a stale one, but a token the server keeps refusing needs a fresh sign-in (ADR-0016). | `src/session.ts`, `handleRefusal` |
| Q-16 | The access message replaces the whole canvas, including export | A refused user holds no canvas content to export | `src/CanvasPage.tsx` |
| Q-17 | A token expiry or an access change on the server closes the whole WebSocket | The provider then reconnects with a renewed token and meets the current role | `src/session.ts`, sync-server Q-7 |
| Q-18 | When two clients change the same field of one sticky while apart, one value wins by Yjs client id, not by time. The later edit can lose. | `Y.Map` orders concurrent writes to one key by the random client id of each document. Different fields of one sticky merge, since each field is its own key (ADR-0007). | `board-model`, `updateSticky` |
| Q-19 | A delete wins over a concurrent move or edit of the same sticky | The delete removes the sticky's key from the `stickies` map. A field write inside the removed nested map has no effect. | `board-model`, `deleteSticky` |
| Q-20 | The local copy stores the role `editor` or `viewer`, never `owner`. A stored `owner` still allows edits. | The server scope says only `read-write` or `readonly`, so `session.ts` stores `read-write` as `editor`. The page reads `owner` for copies from a store that holds it. | `src/session.ts`, `lastRoleFromScope`, `accessFromLastRole` |
| Q-21 | The subject in the database name comes from the access token's `sub` claim. A token with no readable `sub` claim gives a page with no local copy. | The profile username can change. The `sub` claim names the subject the server checks. | `src/localStore.ts`, `subjectFromToken`, `src/main.tsx` |
| Q-22 | An offline reload shows the local copy only while the stored access token is valid. The test realm issues 300 s tokens. After that the page sends the visitor to the identity provider. | Sign-in while the identity provider is unreachable is out of scope. The page needs a signed-in session before it reads a local copy. | `src/auth.ts`, `startAuth` |
| Q-23 | When the database fails to open, `y-indexeddb` raises one unhandled promise rejection in the console. The page still runs without a local copy. | `IndexeddbPersistence` chains on its open promise with no `catch`. `localStore.ts` races that promise and catches its own copy of the failure. | `src/localStore.ts`, `createYIndexeddb` |
| Q-24 | The page builds an explicit `HocuspocusProviderWebsocket` and attaches the document provider to it. The wrapper calls `connect` and `disconnect` on the socket. | In `@hocuspocus/provider` 4.10 both the URL-only path and the explicit-socket path carry `maxDelay` and `messageReconnectTimeout`. The explicit socket keeps the settings visible in one place, and tests read them from `socket.configuration`. A provider on an explicit socket ignores its own `connect` and `disconnect`. | `src/session.ts`, `createLinkProvider` |
| Q-25 | The unsynced change count shows in every link state, as "0 unsynced changes" while connected. The status line itself stays exactly "Connected". | The count sits in its own element, so browser tests that wait for the text "Connected" keep working | `src/CanvasPage.tsx` |
| Q-26 | The unsynced change count counts local Yjs transactions, not stickies. It falls to 0 only when the server acknowledges a sync. | The provider reports only whether unacknowledged updates remain, not which ones | `src/session.ts`, `setUnsynced` |
| Q-27 | The status line shows "Connected" as soon as the socket opens, before the server authenticates. If the link drops in that gap, a new canvas with no last known role stays pending, with no edit controls. | The link state follows the socket. Access follows the server's answer or a local copy's last known role, and a new canvas has neither. | `src/session.ts`, `linkStatus`, `accessFromLastRole` |
| Q-28 | The page reads `invalid-update` from `onClose`, not from `onAuthenticationFailed`, and ignores the close code | The server refuses an update with a document close, and the provider rewrites its code to 1000. Only the reason tells it apart. | `src/session.ts`, `onClose` |
| Q-29 | After `invalid-update` the page keeps the socket and the local copy, but sends no further sync message | A reconnect would send the refused state again, so the session stops until a reload | `src/session.ts`, `stop` |
| Q-30 | Only the owner sees the **Agents** section, and the panel unmounts it on close | The token routes answer only the owner. Unmounting drops the secret from the page. | `src/SharePanel.tsx`, `AgentsSection` |
| Q-31 | The "T" note marker hides with the labels below 50% zoom | The marker belongs to the label layer, which culling hides for the frame-time budget (ADR-0008) | `src/StickyScene.tsx`, `noteMarker` |
| Q-32 | The phase guides the palette and legend only. A sticky of a kind outside the phase still renders and keeps its kind on save. | No write path refuses a kind, so agents and old canvases keep working (ADR-0024) | `src/KindSelect.tsx`, `src/StickyEditForm.tsx` |
| Q-33 | The Canvas view keys act only while the region holds focus. The canvas inside keeps `aria-hidden`. | Arrow keys keep their meaning in fields and lists. The Stickies list stays the accessible view of the map (ADR-0025). | `src/StickyScene.tsx`, `viewKeyPan` |
| Q-34 | The Move live region carries `aria-live="polite"` and no `status` role | The connection line stays the only status, which many tests expect | `src/CanvasPage.tsx` |
| Q-35 | `StickyScene` and `CanvasPage` each hold the 1.25 zoom step | Nine test files mock `StickyScene` without its real exports | `src/StickyScene.tsx`, `src/CanvasPage.tsx` |
| Q-36 | A blur ends Move mode | A click or Tab elsewhere stops the nudges, so no stray arrow key moves a sticky | `src/CanvasPage.tsx` |

## Effect on change

- Keep the "Stickies" list. Tests and assistive technology depend on it.
- A drag or the edit form fixes Q-4 and Q-5 overlaps.
- Keep the drag write on pointer up only. NFR-004 allows one update per drag.
- Keep the view local. A shared view needs a new decision record (ADR-0008).
- Keep the zoom readout as role `note`. Select the connection line by its text, not by role alone.
- Read the role from the provider's scope. Use the last known role of a local copy only until the server answers. The server enforces the role anyway.
- Pass `getAccessToken` as a function, never a fixed token, so each reconnect sends a renewed token.
- Keep `y-indexeddb` behind `src/localStore.ts`. No other module may import it.
- Keep the "Connected" text exact. Put new link details in other elements.
