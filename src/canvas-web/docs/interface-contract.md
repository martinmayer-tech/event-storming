---
title: "Interface Contract: Canvas Web"
summary: "The routes, sign-in, settings, page contract, access states, view controls, and modules of the canvas page."
status: "active"
version: "0.5.0"
---
# Interface Contract - Canvas Web

**Component:** canvas-web
**Package:** `@event-storming/canvas-web`

## Routes

| Path | Behaviour |
|------|-----------|
| `/c/{canvasId}` | Opens that canvas when the id matches `^[a-z0-9-]{1,64}$` |
| `/auth/callback` | Completes the sign-in, then replaces the URL with the path the visitor asked for |
| `/` or any other path | Replaces the URL with `/c/{random UUID}` through `history.replaceState` and opens that canvas |

Every route needs a signed-in user. A visitor with no session, or with an expired access token, goes to the Keycloak sign-in page first.

nginx sends every path to `index.html`.

## Sign-in

`src/auth.ts` and `src/oidcClient.ts` run the OpenID Connect sign-in with `oidc-client-ts` 3.5.0 (ADR-0013).

- The flow is the authorisation code flow with PKCE, with scope `openid profile email`.
- The redirect URI is `{page origin}/auth/callback`. The post-sign-out URI is `{page origin}/`.
- `oidc-client-ts` keeps the user in session storage, so the session ends with the tab.
- `automaticSilentRenew` renews the access token before expiry. `getAccessToken()` always returns the latest token.
- The sign-in carries the requested path and query as its `state`. After the callback, `safeReturnPath` accepts only a path that starts with one `/`. It turns a path under `/auth/callback` into `/`.
- A failed callback shows "Sign-in failed." with a **Sign in again** link to `/`. Any other start-up failure shows "The app could not start." with the same link.
- **Sign out** calls the end-session endpoint. Keycloak then sends the browser back to `/`, which asks for sign-in again.

## Settings

| Setting | When read | Default |
|---------|-----------|---------|
| `VITE_SYNC_URL` | Build time | `ws://{page hostname}:1234` when empty |
| `VITE_OIDC_AUTHORITY` | Build time | `http://localhost:8080/realms/eventstorming` when empty |
| `VITE_OIDC_CLIENT_ID` | Build time | `canvas-web` when empty |
| `VITE_API_URL` | Build time | The HTTP origin of `VITE_SYNC_URL` when empty, such as `http://localhost:1234` |
| `perf` query parameter | Each page load | Off. The value `1` turns on frame timing. |

## Page contract

The end-to-end suite and assistive technology rely on these elements.

| Element | Role or label | Content |
|---------|---------------|---------|
| User menu | `nav`, label "Account", test id `user-menu` | The `preferred_username` claim, cut at 64 characters, then a "Sign out" button |
| Heading | `h1` | The canvas id |
| Status line | role `status` | "Connected" or "Disconnected" |
| View-only badge | text "View only" | Shows only to a viewer |
| Access message | role `alert`, class `access-message` | Replaces the whole canvas when the sync server refuses the connection. See "Access states". |
| Sharing | `section`, label "Sharing" | A "Share" button with `aria-expanded`. It shows once the server grants access. See "Share panel". |
| Palette | `select`, label "Sticky kind" | The eight kind names in legend order. It starts on "Domain event". |
| Text box | label "Sticky text" | Up to 500 characters (`maxLength`) |
| Button | "Add sticky" | Adds a sticky of the selected kind with the text box value, then clears the box |
| Legend | role `list`, label "Legend" | One item per kind in legend order: a hidden swatch of its fill and shape, then its name |
| Zoom group | role `group`, label "Zoom" | The three buttons below, then the zoom readout |
| Zoom out | button "Zoom out" | Zooms by 1/1.25 about the centre of the scene. Disabled at 10% and until PixiJS starts. |
| Zoom in | button "Zoom in" | Zooms by 1.25 about the centre of the scene. Disabled at 400% and until PixiJS starts. |
| Reset view | button "Reset view" | Sets the view to x 0, y 0, scale 1. Disabled until PixiJS starts. |
| Zoom level | `output`, role `note`, label "Zoom level" | The scale as a rounded percentage, such as "100%". The role keeps the readout out of the `status` role. |
| List | role `list`, label "Stickies" | One item per sticky, in `listStickies` order. Each item holds a label that reads "{kind name}: {text}", such as "Command: Place order", then an "Edit" and a "Delete" button. |
| Edit button | button, accessible name "Edit {kind name}: {text}" | Opens the edit form in its item. One form opens at a time. Carries `aria-expanded`. |
| Delete button | button, accessible name "Delete {kind name}: {text}" | Calls `deleteSticky`. Focus moves to the "Edit" button of the next item, or to the "Sticky text" box when no item follows. |
| Edit form | role `form`, label "Edit sticky" | Fields "Text" (up to 500 characters), "Kind" (the eight names), "X", and "Y" (number inputs), then "Save" and "Cancel". The fields start with the values of the sticky, and "Text" takes focus. |
| Save | button in the edit form | Disabled while "X" or "Y" holds no finite number. Calls `updateSticky` with the fields changed since the form opened, closes the form, and returns focus to the "Edit" button. |
| Cancel | button in the edit form | Closes the form, writes nothing, and returns focus to the "Edit" button |
| Canvas file group | role `group`, label "Canvas file" | The two buttons, the hidden file input, and the message line |
| Export JSON | button "Export JSON" | Downloads `{canvasId}.json` with the canvas as JSON. Writes nothing to the document. |
| Import JSON | button "Import JSON" | Opens the file picker through the hidden input |
| File input | file input, label "Canvas JSON file" | Accepts `.json` and `application/json`. Hidden visually and out of the tab order. It resets after each file, so the same file can load again. |
| Import status | role `status` | "Imported {n} sticky. Skipped {m}." or "Imported {n} stickies. Skipped {m}." The line stays hidden until an import succeeds. The page holds this and the connection line as `status` elements, so tests filter by text. |
| Import alert | role `alert` | "Import failed: {reason}". The reason comes from `CanvasJsonError`, or reads "the file is too large" or "the file could not be read". |
| Scene | `aria-hidden` | The PixiJS canvas. A primary-button drag on a sticky moves it. A primary-button drag on empty canvas pans the view. |

The edit form closes when its sticky goes, in this client or another.

## Access states

`connectCanvas` reports a `CanvasAccess` value that follows the provider's answer.

| State | Source | Page |
|-------|--------|------|
| `pending` | Before the server answers | The page offers no edit, import, or drag |
| `granted`, `readOnly: false` | The scope `read-write` | The full page |
| `granted`, `readOnly: true` | The scope `readonly` | The "View only" badge. No add form, no "Edit" or "Delete" buttons, no "Import JSON", and no drag. "Export JSON" stays. |
| `denied` | The refusal reason | The heading and the access message only |

| Reason | Access message |
|--------|----------------|
| `forbidden` | "You do not have access to this canvas. Ask its owner to share it with you." |
| `invalid-token` | "Your sign-in has expired. Reload the page to sign in again." |
| `origin` | "The sync server does not accept this web address." |
| Any other reason (`unknown`) | "The sync server refused the connection." |

The page maps any reason outside the first three to `unknown`, so server text never reaches the page. After `forbidden`, `origin`, or `unknown`, the provider disconnects and stays off until a reload. After `invalid-token`, it keeps trying with the current token.

## Share panel

`SharePanel` calls the sharing API through `createShareApi` with the current access token as a bearer token.

- "Share" opens the panel and loads the member list with `GET /api/v1/canvases/{canvasId}/members`.
- The "Members" list shows each member's email, or the subject when the email is null, and the role.
- The "Pending invites" list shows each invite's email and "{role}, invited". It shows only when an invite exists.
- The owner also sees a form with "Email" (at most 254 characters), "Role" ("Editor" or "Viewer"), and "Invite". The page trims and lower-cases the email.
- The owner sees "Remove {name}" on each member except the owner, and "Withdraw {email}" on each invite.
- An editor or a viewer sees both lists with no controls.
- A refused call shows "The server refused the change ({status})." in a role `alert` line. A network failure shows "The server could not be reached."
- After each change the panel reloads the list.

## Canvas file

`CanvasJsonControls` runs in the browser and calls `board-model` (ADR-0012).

- Export calls `exportCanvas`, then `serialiseCanvas`. It saves the text as a download named `{canvasId}.json` with type `application/json`.
- Import checks the file size first. A file over 5 MB fails with "Import failed: the file is too large", and the page does not read it.
- Import then calls `parseCanvasJson` and `importCanvas`. A failure in parse leaves the document unchanged and shows the alert.
- The singular "sticky" appears when the added count is 1.
- A new attempt clears the previous message.
- Imported stickies reach other clients through the Yjs document, like any other write.

## View

The view holds a pan and a zoom, as `{ x, y, scale }` from `src/viewport.ts`. The scene applies it to its world layer.

- The view lives in this browser. It never enters the Yjs document.
- The scale runs from 0.1 (10%) to 4 (400%). A new page starts at 1 (100%).
- A primary-button drag on empty canvas pans by the pointer movement.
- A wheel event without Ctrl or Meta pans by (-deltaX, -deltaY).
- A wheel event with Ctrl or Meta zooms by `Math.exp(-deltaY * 0.01)` at the pointer. A trackpad pinch sends Ctrl in Chromium.
- The scene calls `preventDefault` on each wheel event.
- A reload resets the view to the default.

Each sticky outside the view and a margin of 100 screen pixels draws with `visible = false`. The scene checks this after each view change and each document change. Below a scale of 0.5 the scene hides the kind name and the text of every sticky. The shape stays visible.

## Performance flag

The URL flag `?perf=1` turns on frame timing. With it, the scene records each render as a `performance.measure` named `canvas-render`. Without it, the scene records no entry. The performance suites in `src/e2e` read these measures.

## Drag

Each sticky node has `eventMode = "static"` and `cursor = "grab"`, and starts a drag on `pointerdown`. The sticky stops that event, so the stage does not pan. The stage has `eventMode = "static"` and `hitArea = app.screen`, and listens for `pointermove`, `pointerup`, and `pointerupoutside`.

- A move only places the node locally. Sync updates leave the dragged node where the pointer holds it.
- The drag converts each pointer position through the layer transform. A drag at any zoom lands the sticky under the pointer.
- Pointer up writes the end position once through `updateSticky` (NFR-004). A drag whose sticky no longer exists writes nothing.
- The node keeps the offset at which the pointer grabbed it.

Each added sticky takes the next cell of a grid with 5 columns, 240 px wide and 200 px tall. A cell fits the largest kind.

## Kind styles

`src/stickyStyles.ts` holds the style table of ADR-0006. The legend, the list, and the scene all read it.

- Each kind maps to a display name, a fill, a width, a height, and a rotation.
- All text uses `#1a1a1a`. Its lowest contrast ratio is 5.29:1, on the hotspot fill.
- A kind outside the eight ids takes the domain-event style and name (R-003).
- The scene draws the kind name in bold above the text, with a thin outline round each shape.
- The hotspot draws as a 120 px square turned 45 degrees. Its labels stay upright inside it.
- Below 50% zoom the scene draws the shape only. The shape keeps its colour, size, and outline.

## Network

`connectCanvas` opens one Hocuspocus provider per page. The document name is the canvas id. The provider calls `getToken` on each connect, so a reconnect sends the renewed token.

The sharing API runs on the sync server at `VITE_API_URL`, under `/api/v1/canvases/{canvasId}`.

## Modules

| Export | File | Contract |
|--------|------|----------|
| `CanvasPage` | `src/CanvasPage.tsx` | Props `canvasId`, `session`, and optional `shareApi`. Renders the page contract, the access states, and the view controls. |
| `UserMenu` | `src/UserMenu.tsx` | Prop `session` (`AuthSession`). Renders the "Account" menu. |
| `SharePanel` | `src/SharePanel.tsx` | Prop `api` (`ShareApi`). Renders the "Sharing" section. |
| `startAuth(client, location, replacePath, now?)` | `src/auth.ts` | Resolves an `AuthSession` (`username`, `getAccessToken()`, `signOut()`), or null when the page leaves for the identity provider. Throws `SignInError` when the callback fails. |
| `safeReturnPath(value)`, `displayName(username)`, `CALLBACK_PATH` | `src/auth.ts` | The return path check, the 64-character name cut, and `/auth/callback` |
| `IdentityClient`, `AuthUser`, `AuthSession` | `src/auth.ts` | The seam between `startAuth` and `oidc-client-ts`. Tests stub `IdentityClient`. |
| `createOidcClient(config)` | `src/oidcClient.ts` | Config `authority`, `clientId`, and `origin`. Returns an `IdentityClient` on a `UserManager`. |
| `createShareApi(baseUrl, canvasId, getToken, doFetch?)` | `src/shareApi.ts` | Returns a `ShareApi` with `listAccess`, `putInvite`, `deleteInvite`, and `removeMember`. Throws `ShareApiError` with the status on a refused call. |
| `apiBaseFromSyncUrl(syncUrl)` | `src/shareApi.ts` | Turns `ws:` into `http:` and `wss:` into `https:`, and keeps the origin |
| `StickyScene` | `src/StickyScene.tsx` | Props `stickies`, optional `onMove(id, position)`, optional `onViewReady(controls)`, and optional `onScaleChange(scale)`. Draws each sticky in its kind style with PixiJS, applies the view, and culls. `onViewReady` gets `SceneControls` (`zoomBy(factor)`, `reset()`) once the scene runs, and `null` when it stops. `onScaleChange` gets the scale at the start and after each change. |
| `CanvasJsonControls` | `src/CanvasJsonControls.tsx` | Props `doc`, `canvasId`, and optional `readOnly`. Renders the "Canvas file" group, runs export and import, and shows the status or alert. With `readOnly` it offers export only. |
| `ZoomControls` | `src/ZoomControls.tsx` | Props `scale`, `ready`, `onZoomIn`, `onZoomOut`, and `onReset`. Renders the "Zoom" group and the "Zoom level" output. Buttons stay disabled while `ready` is false. |
| `viewport` functions | `src/viewport.ts` | `screenToWorld`, `worldToScreen`, `panBy`, `zoomAt`, and `visibleRect`. Constants `MIN_SCALE` (0.1), `MAX_SCALE` (4), and `DEFAULT_VIEWPORT`. No PixiJS or DOM dependency. |
| `isVisible`, `labelsVisible`, `CULL_MARGIN`, `LABEL_MIN_SCALE` | `src/sceneCulling.ts` | `isVisible(rect, bounds, scale)` tests overlap with a margin of 100 screen pixels. `labelsVisible(scale)` is true at or above 0.5. No PixiJS dependency. |
| `StickyEditForm` | `src/StickyEditForm.tsx` | Props `sticky`, `onSave(patch)`, and `onCancel()`. Renders the "Edit sticky" form. `patch` is a `StickyPatch` that holds only the changed fields. |
| `KindSelect` | `src/KindSelect.tsx` | Props `id`, `value`, and `onChange(kind)`. A `select` of the eight kind names in legend order. The palette and the edit form use it. |
| `createDragHandler(commit)` | `src/dragHandler.ts` | Returns a `DragHandler` with no PixiJS dependency: `start(id, origin, pointer)`, `move(pointer)` returns `{ id, x, y }` or `null`, `end(pointer)` calls `commit(id, { x, y })` once, and `activeId()` |
| `KindLegend` | `src/KindLegend.tsx` | Renders the "Legend" list from the style table |
| `STICKY_STYLES` | `src/stickyStyles.ts` | `Record<StickyKind, StickyStyle>` in legend order. `StickyStyle` holds `name`, `fill`, `width`, `height`, and `rotation` in degrees. |
| `STICKY_TEXT_COLOUR` | `src/stickyStyles.ts` | `"#1a1a1a"` |
| `styleForKind(kind)` | `src/stickyStyles.ts` | Returns the style of a kind id. Any other value returns the domain-event style. |
| `connectCanvas(canvasId, url, getToken)` | `src/session.ts` | Returns a `CanvasSession`: `doc`, `status`, `access`, `onStatus(listener)`, `onAccess(listener)`, and `destroy()` |
| `accessFromScope(scope)`, `accessFromFailure(reason)` | `src/session.ts` | Turn the provider's answer into a `CanvasAccess` value |
| `ConnectionStatus` | `src/session.ts` | `"connected"` or `"disconnected"` |
| `CanvasAccess`, `DenialReason` | `src/session.ts` | See "Access states" |
