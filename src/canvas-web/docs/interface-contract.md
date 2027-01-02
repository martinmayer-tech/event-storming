---
title: "Interface Contract: Canvas Web"
summary: "The routes, sign-in, settings, page contract, access states, link states, local copy, presence, history, chat, voice through the proximity service, workshop formats and notes, view controls, keyboard access, and modules of the canvas page."
status: "active"
version: "0.24.32"
---
# Interface Contract - Canvas Web

**Component:** canvas-web
**Package:** `@event-storming/canvas-web`

## Routes

| Path | Behaviour |
|------|-----------|
| `/c/{canvasId}` | Opens that canvas when the id matches `^[a-z0-9-]{1,64}$` |
| `/new`, with an optional `?template={id}` | Makes a new canvas and opens it at `/c/{canvasId}`, with no query. A known template other than `blank` seeds the empty board once, for a person who may edit it (ADR-0193). |
| `/team/agent-tokens` | Opens the **Agent tokens** page of the admin centre (ADR-0194). See "Agent tokens page". |
| `/auth/callback` | Completes the sign-in, then replaces the URL with the path the visitor asked for |
| `/` or any other path | Replaces the URL with `/c/{random UUID}` through `history.replaceState` and opens that canvas |

Every route needs a signed-in user. A visitor with no session, or with an expired access token, goes to the Keycloak sign-in page first.

nginx sends every path to `index.html`. Every response carries these headers (ADR-0155):

| Header | Value |
|--------|-------|
| `Content-Security-Policy` | Scripts and styles from the page origin only. Connections to the page, the sync server, and the identity provider only. No framing. |
| `Referrer-Policy` | `no-referrer` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |

`securityHeaders.ts` builds them from the settings below. The image build and `vite preview` use it. The Vite dev server sends none.

## Sign-in

`src/auth.ts` and `src/oidcClient.ts` run the OpenID Connect sign-in with `oidc-client-ts` 3.5.0 (ADR-0013).

- The flow is the authorisation code flow with PKCE, with scope `openid profile email`.
- The redirect URI is `{page origin}/auth/callback`. The post-sign-out URI is `{page origin}/`.
- `oidc-client-ts` keeps the user in session storage, so the session ends with the tab.
- `automaticSilentRenew` renews the access token before expiry while the link is up.
- `getAccessToken(options?)` is async. It returns the current token when it has 30 s or more left (`RENEWAL_MARGIN_MS`). Otherwise, or with `forceRenewal: true`, it renews through `signinSilent` first. Concurrent calls share one renewal (ADR-0016).
- A failed renewal rejects with `RenewalError`. Its `offline` field tells whether the browser had no network. Its `ended` field tells whether the provider refused the renewal with `invalid_grant`, `login_required`, `interaction_required`, or `consent_required` (ADR-0073). The session stays, so the next call tries again.
- `currentAccessToken()` returns the last token with no renewal. The page reads the subject from it.
- Each REST client takes `getToken`, a `BearerSource` that returns a token or a promise of one. The client awaits it before each request. The page passes `getAccessToken`, so a call after a long outage carries a renewed token (ADR-0092).
- On load, a stored user whose token has expired goes to the identity provider. A page with no network then cannot start, even with a local copy.
- The sign-in carries the requested path and query as its `state`. After the callback, `safeReturnPath` accepts only a path that starts with one `/`. It turns a path under `/auth/callback` into `/`.
- A failed callback shows "Sign-in failed." with a **Sign in again** link to `/`. Any other start-up failure shows "The app could not start." with the same link.
- **Sign out** first closes the local copy and deletes every IndexedDB database whose name starts with `es-canvas:`. It then calls the end-session endpoint. Keycloak sends the browser back to `/`, which asks for sign-in again.
- While sign-out runs, the button reads "Signing out" and takes no press. If a step rejects, the menu shows the alert "Sign-out did not finish. Try again." and enables the button for a retry (ADR-0062).

## Settings

| Setting | When read | Default |
|---------|-----------|---------|
| `VITE_SYNC_URL` | Build time | `ws://{page hostname}:1234` when empty |
| `VITE_OIDC_AUTHORITY` | Build time | `http://localhost:8080/realms/eventstorming` when empty |
| `VITE_OIDC_CLIENT_ID` | Build time | `canvas-web` when empty |
| `VITE_CONNECT_ORIGINS` | Build time | Empty. More origins that the policy allows, separated by commas. |
| `VITE_API_URL` | Build time | The HTTP origin of `VITE_SYNC_URL` when empty, such as `http://localhost:1234` |
| `perf` query parameter | Each page load | Off. The value `1` turns on frame timing. |

## Discovery file

`GET /.well-known/event-storming.json` answers 200 with `Content-Type: application/json` and `Cache-Control: public, max-age=300` (ADR-0196). The body reads `{"service":"event-storming","apiVersion":"v1","apiUrl":"...","syncUrl":"..."}`.

- `syncUrl` is the origin of `VITE_SYNC_URL`, or `ws://{request host}:1234` when empty.
- `apiUrl` is the origin of `VITE_API_URL`, or the HTTP origin of `syncUrl` when empty.
- The image serves it from `/etc/nginx/discovery.conf`, which the build writes with `nginxDiscovery`. It carries the policy headers too.
- The Vite dev and preview servers serve it through `discoveryPlugin`. Preview adds the policy headers, and dev sends none.

## Page contract

The end-to-end suite and assistive technology rely on these elements.

| Element | Role or label | Content |
|---------|---------------|---------|
| User menu | `nav`, label "Account", test id `user-menu` | The `preferred_username` claim, cut at 64 code points (ADR-0113), then a "Sign out" button |
| Heading | `h1` | The canvas id |
| Status line | role `status`, class `status status-{state}` | "Connected", "Reconnecting", "Offline", or "Not syncing". "Connected" stays exactly that text. "Not syncing" shows once sign-out stops the session (ADR-0066). The page then drops its edit controls as for a viewer, but shows no "View only" badge (ADR-0068). |
| Unsynced count | class `unsynced-count`, test id `unsynced-count` | "1 unsynced change" or "{n} unsynced changes". It shows in every link state. |
| View-only badge | text "View only" | Shows only to a viewer |
| Access message | role `alert`, class `access-message` | Replaces the whole canvas when the sync server refuses the connection. See "Access states". |
| Presence list | role `list`, label "People on this canvas", class `presence-list` | One item per actor of the last presence push: the name as text, then an "Agent" badge for an agent. See "Presence and history". |
| History | button "History" with `aria-expanded` | Opens the History panel. It shows once the server grants access. See "Presence and history". |
| Sharing | `section`, label "Sharing" | A "Share" button with `aria-expanded`. It shows once the server grants access. See "Share panel". |
| Workshop format | `fieldset` group "Workshop format" of radio buttons | "Big Picture", "Process Modelling", and "Software Design", in `FORMATS` order. It shows the canvas workshop format and follows remote changes. An editor changes it through `setFormat`. A viewer sees it disabled. No label calls it a phase, because the book keeps that word for stages between pivotal events (ADR-0198). See "Workshop formats and notes". |
| Pain points | button "Pain points" with `aria-expanded` | Opens the pain points panel. See "Workshop formats and notes". |
| Guide | dock button "Guide" with `aria-expanded`, a visible count such as "3/6", and a description such as "Big Picture, 3 of 6 steps done" | Opens the panel "{format} guide": the next format offer, the list "{format} grammar", the list "{format} steps", and the list "{format} hints". Each step reads Met, Ticked, or To do, and the owner gets a "Mark done" checkbox on each unmet step. Once every step is done, an owner or editor gets "Switch to {next format}". Escape closes it and gives focus back (ADR-0207). |
| Not in {format} | text beside the kind in the edit menu of a sticky whose kind lies outside the format | The kind picker names it with `aria-describedby`. It blocks nothing, and a label never shows it (ADR-0207). |
| Palette | kind picker, a `combobox` button with label "Sticky kind" | The kind icons and names of the current workshop format, in legend order. It starts on "Domain event". When the format drops the chosen kind, it offers the first kind of the format. |
| Text box | label "Sticky text" | Up to 500 characters (`maxLength`) |
| Button | "Add sticky" | Adds a sticky of the selected kind with the text box value, then clears the box |
| Restored notice | text and a button "Dismiss", under the top bar | Shows on the first load of a canvas after a restore refusal reloaded it: "This board was restored from a backup. Edits made since that backup may be gone." The polite live region reads it. It stays until **Dismiss** (ADR-0214). |
| Full canvas message | role `status` | Shows to an editor while the canvas holds 20,000 stickies. "Add sticky" and "Undo delete" then do nothing (ADR-0151). |
| Legend | role `list`, label "Legend" | One item per kind of the current workshop format, in legend order: a hidden SVG swatch of its fill and outline, then its name. The swatch holds no text. |
| Zoom group | role `group`, label "Zoom" | The three buttons below, then the zoom readout |
| Zoom out | button "Zoom out" | Zooms by 1/1.25 about the centre of the scene. Disabled at 10% and until PixiJS starts. |
| Zoom in | button "Zoom in" | Zooms by 1.25 about the centre of the scene. Disabled at 400% and until PixiJS starts. |
| Reset view | button "Reset view" | Sets the view to x 0, y 0, scale 1. Disabled until PixiJS starts. |
| Zoom level | `output`, role `note`, label "Zoom level" | The scale as a rounded percentage, such as "100%". The role keeps the readout out of the `status` role. |
| List | role `list`, label "Stickies" | One item per sticky, in `listStickies` order. Each item holds a label that reads "{kind name}: {text}", such as "Command: Place order". A sticky with a note adds "Technology note: {note}". Then come a "Move" button, an "Edit" button, and a "Delete" button. A viewer sees none of the three. |
| Move button | button, accessible name "Move {kind name}: {text}", with `aria-pressed` | Starts and ends Move mode for its sticky. See "Keyboard access". |
| Move live region | `aria-live="polite"`, no role, class `visually-hidden` | After each nudge: "{kind name} {text} at x {x}, y {y}", with the position the nudge wrote (ADR-0083). After a delete: "Deleted {kind name}: {text}". After an undo: "Restored {kind name}: {text}". After another client deletes the sticky under edit: "Another person deleted {kind name}: {text}" (ADR-0059). It never reads the note. |
| Edit button | button, accessible name "Edit {kind name}: {text}" | Opens the edit form in its item. One form opens at a time. Carries `aria-expanded`. |
| Delete button | button, accessible name "Delete {kind name}: {text}" | Calls `deleteSticky` in a transaction with the page's delete origin. Focus moves to the "Edit" button of the next item, or to the "Sticky text" box when no item follows. |
| Undo delete | button "Undo delete", before the list | Shows to an editor while the page holds a delete to undo. Restores the latest sticky this page deleted, with its id, kind, text, note, and position. Focus moves to that sticky's "Edit" button (ADR-0056). After a group step it reads "Undo move", "Undo duplicate", "Undo kind change", or "Undo delete" for that step (ADR-0189). After **Tidy up** it reads "Undo tidy up" (ADR-0197). |
| Select all | checkbox "Select all", before the list | Shows to an editor with at least one sticky. Checked when every sticky is selected, mixed for part of the list. A click selects every sticky, or clears them all (ADR-0189). |
| Row checkbox | checkbox "Select {kind name}: {text}" in each row | Shows to an editor. A click adds the sticky to the selection or takes it out. Shift with a click adds every row from the last row a click changed (ADR-0189). |
| Selection bar | role `toolbar`, label "Selection" | Shows to an editor while two or more stickies are selected. Holds "{n} selected", a kind picker labelled "Change kind" that reads "Mixed kinds" for mixed kinds, and icon buttons "Duplicate {n} stickies", "Delete {n} stickies", and "Clear selection" (ADR-0189). |
| Connect | icon button "Connect {first text} to {second text}" in the selection bar | Shows with exactly two stickies selected and no connector between them. Joins the first sticky picked to the second as one undo step (ADR-0190). |
| Remove the connector | icon button "Remove the connector" in the selection bar | Shows with exactly two stickies selected that a connector joins. Removes it as one undo step. |
| Pivotal event | icon button "Pivotal event" with `aria-pressed` in the edit menu of a domain event | Sets or clears the sticky's `pivotal` flag (ADR-0190) |
| Pivotal events | button "Pivotal events" with `aria-expanded` in the panel dock | Opens a panel whose list "Pivotal events" holds a button per pivotal event, sorted by `x`, then `y`, then `id`. A button centres the view on its event. |
| Pivotal line | drawn on the board | A pivotal event draws a dashed dark grey line, `#5b616b`, at its sticky's centre, across the whole culled area. It is 2 screen pixels wide at any zoom, sits under the stickies, takes no press, and moves with the sticky. No strip or tape names the event (ADR-0199). |
| Sticky text | drawn on the board | Text wraps inside the shape, breaks long words, shrinks from 14 to 10 pixels (a bare label from 22 to 14), then ends with an ellipsis. Hotspot and opportunity labels turn 45 degrees with the shape. The data and the edit form keep the full text (ADR-0199). |
| Lane tab | drawn on the board | Starts 12 pixels right of the measured tool rail, and never left of 112 screen pixels (ADR-0199). |
| Structure | button "Structure" with `aria-expanded` in the panel dock | Opens a panel with the lists "Lanes" and "Frames". Each row has "Go to {lane or frame} {name}", and for an editor "Rename {lane or frame} {name}" and "Delete {lane or frame} {name}". Rename opens a field named "Lane name" or "Frame name" in place (ADR-0190). An editor also gets **Tidy up**, which runs `arrangeBoard` as one undo step and announces "Board tidied" or "Board already tidy" (ADR-0197). |
| Board structure | list "Board structure" in the "Sticky tools" navigation, after the list "Sticky kinds" | Buttons "Add Lane", "Add Frame", and "Add Label". Each shows a guide as a tooltip and as its description. A lane and a frame land in the middle of the view. A label opens its text on the board (ADR-0190). |
| Workshop | button "Workshop" with `aria-expanded` in the panel dock | Opens a panel with the sections "Facilitation", "Vote", "Progress", and "People". See "Workshop" below (ADR-0191). |
| Workshop steps | group "Workshop steps" in the top bar | Shows to everyone. A dot per step with `aria-current="step"` on the current one, the step name, the timer, and the follow line. For an owner each dot is a 24 px button that sets the step. |
| Validated | icon button "Validated" with `aria-pressed` in the edit menu of a domain event | Sets or clears the sticky's `validated` tick (ADR-0191) |
| Resolved | icon button "Resolved" with `aria-pressed` in the edit menu of a hotspot | Sets or clears the sticky's `resolved` tick |
| Pin my interest | icon button "Pin my interest" with `aria-pressed` in the edit menu | Pins or unpins the sticky for the person |
| Add a reaction | icon button "Add a reaction" with `aria-expanded` in the edit menu, for an owner or editor | Opens the group "Reactions" of seven buttons, such as "👍 Thumbs up", each with `aria-pressed`. A pick gives or takes back the reaction, closes the picker, and the live region announces it. Escape closes it and gives focus back (ADR-0206). |
| Reactions on {sticky} | group of buttons over the selected sticky's drawn pills | Each reads such as "👍 3, you reacted", with `aria-pressed`, and its title lists who reacted. A press toggles the reaction. "{n} more reactions" opens the picker (ADR-0206). |
| Rephrase | icon button "Rephrase" with `aria-pressed` in the edit menu of every kind but a label | Sets or clears the sticky's `rephrase` flag, and the board draws a flag on it. The sticky never rotates (ADR-0193). |
| Templates | `section` "Start from a template" on the home page, with the list "Templates" | One link per template but Blank, with its name and description, to `/new?template={id}`. **New canvas** stays the blank start (ADR-0193). |
| Edit form | role `form`, label "Edit sticky" | Fields "Text" (up to 500 characters), "Kind" (the kinds of the current workshop format plus the kind of the sticky), "Technology note" (a textarea of up to 500 characters), "X", and "Y" (number inputs that take fractions, ADR-0091), then "Save" and "Cancel". The fields start with the values of the sticky, and "Text" takes focus. |
| Save | button in the edit form | Disabled while "X" or "Y" holds no finite number, or a value past 100,000,000 either way. An unchanged far value from an older canvas still saves (ADR-0080). Calls `updateSticky` with the fields changed since the form opened. Save sends an emptied note as "", which clears it. Save then closes the form, and returns focus to the "Edit" button. |
| Cancel | button in the edit form | Closes the form, writes nothing, and returns focus to the "Edit" button. Escape anywhere in the form does the same. |
| Canvas file group | role `group`, label "Canvas file" | The two buttons, the hidden file input, the live region, and the alert line |
| Export JSON | button "Export JSON" | Downloads `{canvasId}.json` with the canvas as JSON. Writes nothing to the document. |
| Import JSON | button "Import JSON" | Opens the file picker through the hidden input |
| File input | file input, label "Canvas JSON file" | Accepts `.json` and `application/json`. Hidden visually and out of the tab order. It resets after each file, so the same file can load again. |
| Import status | role `status` | "Imported {n} sticky. Skipped {m}." or "Imported {n} stickies. Skipped {m}." The line renders inside the group's `aria-live` region. The region waits empty from the first render (ADR-0072). The page holds this and the connection line as `status` elements, so tests filter by text. |
| Import alert | role `alert` | "Import failed: {reason}". The reason comes from `CanvasJsonError`, or reads "the file is too large" or "the file could not be read". |
| Canvas view | role `region`, label "Canvas view", `tabIndex` 0 | Wraps the scene and takes the view keys. See "Keyboard access". |
| Scene | class `sticky-scene`, `aria-hidden` | The PixiJS canvas. A primary-button drag on a sticky moves it. A primary-button drag on empty canvas pans the view. A right-button or middle-button drag pans it anywhere, over a sticky too (ADR-0177). |

The open edit form hides "Delete". The form closes when another client or an agent deletes its sticky (ADR-0059).

## Access states

`connectCanvas` reports a `CanvasAccess` value that follows the provider's answer. Before the answer, a local copy's last known role sets the value.

| State | Source | Page |
|-------|--------|------|
| `pending` | Before the server answers, with no local copy or no stored role | The page offers no edit, import, or drag |
| `granted`, `readOnly: false` | A local copy with a last known role of `owner` or `editor`, before the server answers | The full page |
| `granted`, `readOnly: true` | A local copy with a last known role of `viewer`, before the server answers | The read-only page below |
| `granted`, `readOnly: false` | The scope `read-write` | The full page |
| `granted`, `readOnly: true` | The scope `readonly` | The "View only" badge. No add form, no "Edit" or "Delete" buttons, no "Import JSON", and no drag. "Export JSON" stays. |
| `denied` | The refusal reason | The heading and the access message only |

| Reason | Access message |
|--------|----------------|
| `forbidden` | "You do not have access to this canvas. Ask its owner to share it with you." |
| `invalid-token` | "Your sign-in has expired. Reload the page to sign in again." |
| `canvas-limit` | "You own the most canvases that one person may have. Open one of your canvases instead." |
| `invalid-update` | "The server refused a change from this page. Reload the page to continue." |
| `origin` | "The sync server does not accept this web address." |
| Any other reason (`unknown`) | "The sync server refused the connection." |

The page maps any authentication refusal other than `canvas-limit`, `forbidden`, `invalid-token`, and `origin` to `unknown`, so server text never reaches the page. After `forbidden`, `invalid-update`, `origin`, or `unknown`, the provider disconnects and stays off until a reload. A `forbidden` refusal also deletes the local copy of that canvas.

`invalid-update` comes from a document close, not an authentication refusal. The sync server sends it when its update check refuses an update from this page (ADR-0020). The close always arrives with code 1000, so `ProviderConfig.onClose` reads only its reason. The session treats it as final: it stops the heartbeat, disconnects the provider, sends no further sync message, and shows the reload prompt. The local copy stays.

After `invalid-token`, the canvas stays mounted and editable. The session forces a token renewal and authenticates again, up to 3 times in a row. A success resets the count. The access message shows only after a fourth refusal in a row, or when the provider refuses the renewal. Any other failed renewal shows no message, and the status reads "Offline". While online, the session tries again after 1 s, doubling the wait up to 30 s. A success resets the wait (ADR-0073). The next connect or `online` event also tries again.

## Link states

`connectCanvas` reports a `ConnectionStatus` (ADR-0016).

| State | When |
|-------|------|
| `connected` | The socket is open, the browser is online, and no renewal waits |
| `reconnecting` | The link dropped, and no reconnect attempt has failed yet |
| `offline` | A reconnect attempt failed, the browser fired `offline`, or a renewal failed and waits to try again |

- The socket waits at most 5 s between reconnect attempts (`MAX_RECONNECT_DELAY_MS`).
- The socket treats a link with no message for 10 s as dead (`DEAD_LINK_TIMEOUT_MS`).
- While connected, the session writes an awareness field `heartbeat` after 4 s with no other awareness update (`HEARTBEAT_INTERVAL_MS`). The server echo keeps a healthy idle link under the dead-link timeout.
- One pacer in `src/awarenessPacer.ts` sends every awareness field. It sends at most one update per 300 ms and at most 36 in 10 s, under the server cap of 40 (ADR-0209).
- The window `online` event connects and authenticates at once, unless a refusal stopped the session.
- `unsyncedChanges` counts local Yjs transactions. It falls to 0 when the provider reports no unacknowledged changes.

## Local copy

`src/localStore.ts` keeps a local copy of each canvas in IndexedDB through `y-indexeddb` 9.0.12 (ADR-0017). `data-contract.md` holds the database layout.

- `main.tsx` reads the subject from the access token's `sub` claim and opens the store for that subject and canvas.
- `openCanvas` loads an existing copy into a new Yjs document, then connects. The provider sends the restored edits to the server.
- A store that does not load within 3 s (`LOAD_TIMEOUT_MS`) counts as unavailable. The page then runs without a local copy and logs a warning.
- The session creates the copy only after the server first acknowledges a sync. No copy exists before that.
- After each successful authentication, the session stores the last known role: `editor` for `read-write`, `viewer` for `readonly`.
- Without IndexedDB, or without a readable `sub` claim, the page runs without a local copy.
- Warnings never hold canvas content or the subject.

## Presence and history

The sync server pushes two stateless messages over the provider (ADR-0023). `parseStatelessMessage` checks each against the OpenAPI shapes and keeps only the schema fields. A message of an unknown type or a bad shape gives null, and the page ignores it.

- A `presence` push replaces `session.presence` and reaches each `onPresence` listener. The "People on this canvas" list shows the actors in the server's order: persons first, then agents.
- An agent shows an "Agent" text badge, so colour is not the only cue.
- Names and excerpts render as text, never as HTML. No name comes from client awareness state.
- A `history` push reaches each `onHistory` listener. The History panel shows the pushed entry only while the panel is open.

The History panel:

- "History" toggles a `section` labelled by its heading "History". The heading takes focus on open. Each opening reads the newest 50 entries through `GET /api/v1/canvases/{canvasId}/history?limit=50`.
- While it loads, a role `status` line reads "Loading history". A failed read shows "History is unavailable" in a role `alert` line. An empty history shows "No changes yet".
- The "History entries" list holds one row per entry, newest first. A row holds the actor name, an "Agent" badge for an agent, and the action word. It ends with the excerpt and a `time` element.
- The action words are "added", "edited", and "deleted".
- The `time` element reads the age, such as "2 min ago", "3 h ago", or "1 d ago". An age under 60 s reads `just now`. Its `dateTime` and `title` hold the ISO time. The ages refresh every 30 s.
- A pushed entry with a new id goes to the top. One with a known id, from a merge, replaces its row in place.
- "Load older" reads the next 50 entries with `before`. It shows while `next` is not null. If a push already shows a row, the row keeps its pushed form. When the last page arrives, focus moves to the list. Each open resets the older page load state, so a close during a load leaves "Load older" usable (ADR-0060).
- While the panel is open, each return of the link to `connected` reads the newest 50 entries again. It then reads older pages until one reaches the newest shown row. One catch-up reads at most `MAX_CATCH_UP_PAGES` (4) pages, and an empty panel reads one (ADR-0095). The panel adds each missed entry and replaces each known one with the server version. Rows follow id order, newest first (ADR-0093). If the pages reach the shown rows, "Load older" keeps its cursor (ADR-0070). Otherwise the panel keeps only rows newer than the pages, and "Load older" continues from the last page.
- A late answer for a closed panel changes nothing.
- Above the entries, the section "Agent batches" lists each agent batch on the board, newest first (ADR-0197). Each row reads "{name} added {summary}", such as "Design bot added 3 stickies and 2 connectors". The name comes from the people list or the presence list, else "An agent".
- "Show {summary} from {name}" fits the batch's stickies in view with padding, at 100% at most. An owner or an editor also gets "Undo {summary} from {name}". **Undo** deletes the whole batch as one step of the page's undo, so one Ctrl+Z brings back its stickies, lanes, frames, and connectors. The live region announces "Removed {summary} from {name}".

## Board snapshots

The History panel holds a "Snapshots" section above the agent batches (ADR-0210). `src/snapshotApi.ts` calls the snapshot routes with the bearer token, checks each answer against the `BoardSnapshot` shape, and keeps only its fields.

- An owner or an editor gets the "Snapshot name" field and **Save snapshot**. An empty name lets the server name the snapshot after the workshop step. A name past 80 characters disables the button. The live region announces "Saved snapshot {name}".
- The list holds one row per snapshot, newest first. A row holds the name and a line on who saved it, when, at which step, and with how many stickies. A step change shows "Saved at a step change".
- "Open snapshot {name}" opens a read-only dialog. It loads the stored state, draws it with the shared renderer, and offers **Zoom out**, **Fit**, and **Zoom in**. The picture sits in a focusable region, so arrow keys scroll it.
- The dialog offers **Export image**, **Export PDF**, **Export report**, and **Export canvas file**. The first three open the board's own dialogs on the snapshot. The last saves `{canvasId}-snapshot.json`.
- "Delete snapshot {name}" shows for the owner and for the editor who saved it.
- With two or more snapshots, "Compare two snapshots" offers **From** and **To**, the two newest by default. **Compare** opens a dialog with the counts, a legend, and the later board with a mark per change. One list per kind of change follows under its heading.
- A `snapshot` push from a step change reads the list again. Both dialogs render on the page body, trap focus, close on Escape, and give focus back to the opener.

## Live cursors and locks

The page shows where the others work and locks the stickies they hold (ADR-0209).

- The session sends the pointer as `cursor` in whole board units. It sends null when the pointer leaves the board or rests on a panel, the rail, or a bar.
- A touch pointer never moves or clears the cursor. A touch-only device, with `(pointer: coarse)` and no `(any-pointer: fine)`, sends the board point at the centre of the canvas part that `window.visualViewport` shows. It sends it when the scene starts, after each view change, and on each visual viewport resize (ADR-0238).
- The session sends `editing` as `{ids, mode}` while the person works on a sticky. That covers its text, its edit form, a move from the list, and a drag. It sends null when they stop, and always null for a viewer.
- `src/livePeers.ts` reads the others' states. It needs the server's `user` stamp, and takes the colour from `authorColour(user.id)`.
- `src/presenceLayer.ts` draws each cursor with a name label in a DOM layer over the board, marked `aria-hidden`. It eases each cursor in a straight line over 300 ms, and places it at once with reduced motion on. A cursor hides after 5 s with no move.
- A held sticky gets an outline in the holder's colour with a lock mark and their name. Outlines never reach board images.
- The page refuses to open, drag, delete, or move a sticky that another person holds. Another tab of the same person holds nothing. Its edit menu reads "Locked: Ana is editing this sticky" and offers only **Duplicate**. Its row in the Stickies list shows the same words, and the row's Move, Edit, and Delete buttons point to them with `aria-describedby`.
- A live region announces the lock when the person selects a held sticky, and when the page refuses a change.
- When two people start on one sticky at once, the earlier server stamp wins. The other page closes its text form without saving and names the person who started first.

## Share panel

`SharePanel` calls the sharing API through `createShareApi` with a bearer token from `getAccessToken` (ADR-0092).

- "Share" opens the panel, moves focus to its heading "Sharing", and loads the member list with `GET /api/v1/canvases/{canvasId}/members`.
- The "Members" list shows each member's email, or the subject when the email is null, and the role.
- The "Pending invites" list shows each invite's email and "{role}, invited". It shows only when an invite exists.
- The owner also sees a form with "Email" (at most 254 characters), "Role" ("Editor" or "Viewer"), and "Invite". The page trims and lower-cases the email.
- The owner sees "Remove {name}" on each member except the owner, and "Withdraw {email}" on each invite.
- An editor or a viewer sees both lists with no controls.
- A refused call shows "The server refused the change ({status})." in a role `alert` line. A network failure shows "The server could not be reached."
- After each change the panel reloads the list. After a refused change, the refusal shows once the reload ends (ADR-0089).
- Each open clears the lists. A role `status` line reads "Loading members" until the fresh list or an error arrives (ADR-0061).
- A close or a newer request makes an older answer stale. A stale answer sets neither the list nor the error.
- One invite, remove, or withdraw runs at a time. A submit or click during a running request sends nothing (ADR-0071).
- The dialog shows the board id in code font beside the icon button "Copy board id". The icon button "Copy board name" sits beside the board name. Each copies its own text, and a polite line announces "Board id copied" or "Board name copied" (ADR-0197).

The owner also sees an **Agents** section (ADR-0019). A member who is not the owner never sees it.

- The section loads `GET /api/v1/canvases/{canvasId}/agent-tokens` each time the panel opens.
- The "Agent tokens" list shows each token's name, "{role} · token ends in {time left} · {date}", and a "Revoke {name}" button (ADR-0197). With no token it shows "No agent has a token for this canvas."
- A form with "Agent token name" (64 code points at most, ADR-0079), "Token permission" ("Editor" or "Viewer"), "Ends after", and "Add agent" issues a token. It sends a `POST`. The name field has the hint "The agent appears under this name on the board." (ADR-0194).
- A trimmed name above 64 code points shows "Use at most 64 characters for the agent token name." and sends no request.
- After an issue, the "New agent token" box shows the secret once, with "Copy it now. The token will not show again." and the "Copy" and "Done" buttons. "Done" drops the secret, and closing the panel unmounts it.
- "Revoke {name}" calls `DELETE .../agent-tokens/{tokenId}` and shows "Revoked {name}."
- One add or revoke runs at a time. A submit or click during a running request sends nothing, so a double click issues one token. The section sets `aria-busy` while a request runs (ADR-0071).
- After a refused add or revoke, the section reloads the token list. The refusal shows once the reload ends (ADR-0089).
- The section shows the codes `token-limit`, `invalid-body`, and `token-not-found` as plain text, and any other refusal with the generic text. An `invalid-body` reads "The server refused the agent token name or permission."
- The section lists board tokens only. Team tokens show on the **Agent tokens** page.

Every member also sees a **Team agent tokens** section when a team token works on the board (ADR-0195).

- The section loads `GET /api/v1/canvases/{canvasId}/team-tokens` each time the panel opens. A board with no team token, or a refused load, shows no section.
- The "Team agent tokens on this board" list shows each token's name and "{role} · token ends in {time left} · {date}", with no buttons.
- A team Owner or Admin also sees the link "Manage team tokens on the Agent tokens page" to `/team/agent-tokens`. The panel reads the role through the optional `teamApi.me`.

## Agent tokens page

`AgentTokensPage` serves `/team/agent-tokens` (ADR-0194). It calls the team routes through `createTeamApi` with the person's access token. The **Team** page links to it for Owners and Admins.

- A Member sees "Only Owners and Admins manage agent tokens." and no list. A `not-allowed` refusal shows the same text.
- The "Agent tokens" table lists every active token. Its columns are:
  - "Agent token name"
  - "Kind", which reads "Board token" or "Team token"
  - "Board", where each board name links to its board, and a team token with none reads "No boards yet"
  - "Token permission", "Issued by", and "Ends on", which adds the time left. A token with more than 90 days left also shows the badge "More than 90 days left" (ADR-0197).
- "Revoke {name}" opens a modal dialog "Revoke {name}?" that says the agent loses access to every board of the token at once. Focus stays inside it and returns after it closes. A revoke shows "Revoked {name}."
- The form "Create a team token" takes "Agent token name" (64 code points at most), "Token permission", and "Ends after". "Create team token" issues it.
- "Ends after" is a select with eleven choices from 6 hours to 12 months, 7 days by default (ADR-0197). Both this form and the Share panel use it. It sends the choice as `expiresIn`. 60 and 90 days show a caution under the field. 6 and 12 months show a warning in a role `alert` line. The field names that line in `aria-describedby`.
- After an issue, the "New team token" box shows the secret once, with "Copy it now. The token will not show again."
- The page shows the codes `token-limit`, `rate-limited`, `invalid-body`, and `token-not-found` as plain text, and any other refusal with the generic text.
- One issue or revoke runs at a time, and the page sets `aria-busy` while a request runs.

## Agent notice and author names

An agent batch lands as finished work, with no review bar and no keep step (ADR-0197).

- `AgentNotice` shows a short notice when a batch the page has not seen arrives. It reads "{name} added {summary}", or "An agent added {summary}". Batches already on the board when the page opens show no notice.
- The polite live region announces the same text. The notice fades after 5 s (`AGENT_NOTICE_MS`) with no click. It holds no control and never takes focus. A viewer sees it too.
- The History panel lists and undoes the batches. See "Presence and history".
- Each sticky with an author draws the author's name in small text along the bottom edge of its shape, with no colour strip. On a hotspot or opportunity, the name and the pin avatars turn with the diamond (ADR-0205). An agent's name reads "Agent: " and the token name, or "Agent" when the page lacks the token name. A long name ends in an ellipsis and keeps the prefix, and the name hides below the label scale.
- No sticky draws the agent spark (ADR-0205). The name joins the badge key of ADR-0191, so only stickies on screen draw it, and only on change (ADR-0197).

## Workshop formats and notes

The workshop format, the pain points panel, and the technology note follow ADR-0024. ADR-0198 renames the phase setting to workshop format. The Yjs key stays `phase`.

- `useFormat(doc)` reads `formatOf` and follows each document update. It never creates the `canvas` root.
- `FORMAT_KINDS` of the format sets the palette, the legend, and the edit form kinds. The format blocks no kind. A sticky of another kind still renders, lists, and stays editable, and keeps its kind on save.
- The "Pain points" button opens a section labelled by its heading "Pain points". The heading takes focus on open. Its list "Pain points" holds a button per hotspot and opportunity, sorted by `y`, then `x`, then `id`. Each button shows the kind swatch, then the kind name and the text, as in "Hotspot: Slow refunds" (ADR-0188).
- Blank text reads "Untitled", after the kind name. With none of either kind, the panel reads "No hotspots or opportunities yet".
- A hotspot button calls `SceneNavigation.centreOnSticky(id)`. The view centres on the sticky at the current zoom.
- A sticky with a note shows a 16 px "T" tag in the top-right corner of its label area. The tag hides with the labels below 50% zoom.
- The scene never draws the note. The list and the form render it as text, never as HTML.

## Canvas file

`CanvasJsonControls` runs in the browser and calls `board-model` (ADR-0012).

- Export calls `exportCanvas`, then `serialiseCanvas`. The file is version 2, with the workshop format in `workshopFormat` and each note. It saves the text as a download named `{canvasId}.json` with type `application/json`.
- Export adds the download link to the document, clicks it, and removes it. It revokes the object URL 40 s later, so a browser that starts the download late can still read it (ADR-0063).
- Import checks the file size in bytes first. A file over 15 MiB fails with "Import failed: the file is too large", and the page does not read it. The limit allows 3 bytes per character (ADR-0063).
- Import then calls `parseCanvasJson` and `importCanvas`. It reads versions 1 and 2, and sets the workshop format when the file names one in `workshopFormat` or the older `phase`. A failure in parse leaves the document unchanged and shows the alert.
- The singular "sticky" appears when the added count is 1.
- A new attempt clears the previous message.
- Imported stickies reach other clients through the Yjs document, like any other write.

## View

The view holds a pan and a zoom, as `{ x, y, scale }` from `src/viewport.ts`. The scene applies it to its world layer.

- The view lives in this browser. It never enters the Yjs document.
- The scale runs from 0.1 (10%) to 4 (400%). A new page starts at 1 (100%).
- A primary-button drag on empty canvas pans by the pointer movement.
- A right-button or middle-button drag pans by the pointer movement anywhere on the scene, for editors and viewers (ADR-0177).
- The canvas calls `preventDefault` on `contextmenu`, so the browser menu stays closed. It also calls it on a middle-button `mousedown`, so the browser starts no autoscroll.
- A wheel event without Ctrl or Meta pans by (-deltaX, -deltaY).
- A wheel event with Ctrl or Meta zooms by `Math.exp(-deltaY * 0.01)` at the pointer. A trackpad pinch sends Ctrl in Chromium.
- The scene calls `preventDefault` on each wheel event.
- Two touch pointers pan by the move of their midpoint and zoom about it by the change in their distance (ADR-0236). The second finger cancels a marquee, a drag, or a resize that the first began, and puts back the selection. The gesture lasts until every finger lifts. A lone touch pointer acts as a primary button.
- A reload resets the view to the default.

Each sticky outside the view and a margin of 100 screen pixels draws with `visible = false`. The scene checks this after each view change and each document change. Below a scale of 0.5 the scene hides the kind name and the text of every sticky. The shape stays visible.

## Keyboard access

The keys follow ADR-0025.

Canvas view keys act only while the "Canvas view" region holds focus. The region calls `preventDefault` on each key it handles, so the page does not scroll. A key with Ctrl, Meta, or Alt passes through.

| Key | Action |
|-----|--------|
| Arrow key | `panBy` 50 screen pixels. ArrowRight shows the area to the right. |
| Shift with an arrow key | `panBy` 200 screen pixels |
| `+` or `=` | `zoomBy(1.25)` about the centre, as "Zoom in" |
| `-` | `zoomBy(1 / 1.25)` about the centre, as "Zoom out" |
| `0` | `reset()`, as "Reset view" |
| Ctrl+A or Cmd+A | Selects every sticky (ADR-0189). It works on the sticky list too. |
| Escape | Clears the selection |
| Delete or Backspace | Deletes the selection: one sticky alone, or the group as one undo step (ADR-0186, ADR-0189) |

Move mode:

- A press on "Move" sets `aria-pressed` to true. One sticky at most holds Move mode.
- An arrow key nudges the sticky by 10 canvas pixels. Shift with an arrow nudges it by 50.
- Each nudge writes the changed axes once through `updateSticky`, the same write as the end of a drag.
- A nudge or drag stops at 100,000,000 either way, so the view can still centre the sticky (ADR-0080).
- Each axis moves on its own. An axis the move leaves alone keeps its value. An axis whose clamp would go against the move keeps its value (ADR-0083).
- Enter, Escape, or a blur ends Move mode. Focus stays on "Move".
- Each nudge updates the live region text.

Undo delete:

- Ctrl+Z or Cmd+Z, without Shift or Alt, acts as "Undo delete" (ADR-0056).
- The keys do nothing in an input, a textarea, a select, or editable text, which keep their own undo.
- Only this page's deletes enter the stack. Edits, moves, and other people's changes never do.
- A delete whose sticky came back by import or from another client changes nothing on undo. Undo skips that delete and restores the sticky deleted before it. The live region and focus name the restored sticky (ADR-0078).

Remote delete of the sticky under edit:

- The edit form closes, and the live region names the sticky (ADR-0059).
- If focus fell to the page body, it moves to the next sticky's "Edit" button, or to "Sticky text" when none follows.
- Focus on any other control stays there.

Panel focus:

- Share, History, and Pain points each hold an `h2` with `tabIndex` -1. Opening a panel focuses it.
- Escape inside an open panel closes it and returns focus to its toggle. `aria-expanded` turns false.
- Each Escape handler stops the event, so one press closes one thing.

## Performance flag

The URL flag `?perf=1` turns on frame timing. With it, the scene records each render as a `performance.measure` named `canvas-render`. Without it, the scene records no entry. The performance suites in `src/e2e` read these measures.

## Drag

Each sticky node has `eventMode = "static"` and `cursor = "grab"`, and starts a drag on `pointerdown`. The sticky stops that event, so the stage does not pan. The stage has `eventMode = "static"` and `hitArea = app.screen`, and listens for `pointermove`, `pointerup`, and `pointerupoutside`.

- A move only places the node locally. Sync updates leave the dragged node where the pointer holds it.
- The drag converts each pointer position through the layer transform. A drag at any zoom lands the sticky under the pointer.
- Pointer up writes the end position once through `updateSticky` (NFR-004). A drag whose sticky no longer exists writes nothing.
- The node keeps the offset at which the pointer grabbed it.
- A press on one sticky of a selection of two or more drags the whole selection by one offset. Pointer up writes every position in one undo step. A press with no move selects that sticky alone (ADR-0189).
- Shift with a press adds the sticky to the selection or takes it out, and starts no drag.
- For an editor, a left press on empty board starts a marquee. A pointer move redraws its one rectangle. Release adds every sticky whose box it touches, unless the drag stayed under 4 screen pixels. A viewer's left press pans.

Each added sticky takes the next cell of a dense grid with 5 columns, 176 px wide and 116 px tall, from (40, 40). A domain event fits its cell with a 16 px gap, and a wider kind covers the edge of the next cell (ADR-0200).

## Kind styles

`src/stickyStyles.ts` re-exports the style table of ADR-0006 from `@event-storming/board-model/image`, so the image renderer reads the same copy (ADR-0203). The legend, the list, and the scene all read it.

- Each kind maps to a display name, a fill, a width, a height, a rotation, and an outline.
- All text uses `#1a1a1a`. Its lowest contrast ratio is 5.66:1, on the hotspot fill.
- A kind outside the thirteen ids takes the domain-event style and name (R-003).
- The glossary kind takes a pale blue-grey `rectangle` of 240 by 120 px, `#dde6f3`. Its kind guide says to place it below the flow (ADR-0193).
- Domain event, actor, hotspot, and opportunity take `rectangle`. Command takes `arrow`, read model `cut-top`, external system `hexagon`, and aggregate `octagon` (ADR-0177). Policy, value created, and value destroyed take `rounded`.
- The first eight kinds each have their own outline and size. Hotspot and opportunity share a shape, and so do value created and value destroyed. Each pair keeps a lightness ratio of at least 1.5:1 (ADR-0188).
- The scene draws each outline as one `Graphics.poly` path at every zoom, with a thin stroke. The kind name sits in bold above the text.
- The "T" tag moves left by the 20 px corner cut on the `arrow`, `cut-top`, and `hexagon` outlines.
- The `octagon` outline cuts each corner by 28 px at 45 degrees. Its labels and "T" tag move in by 14 px, so they clear the cuts.
- The sticky layer is a Pixi render group (`isRenderGroup: true`), so the GPU applies the pan and zoom transform.
- The hotspot and the opportunity draw as a 120 px square turned 45 degrees. Their labels stay upright inside it.
- Below 50% zoom the scene draws the shape only. The shape keeps its colour, size, and outline.

## Workshop

The Workshop dock panel and the step strip run a Big Picture workshop (ADR-0191). The page learns its own subject, name, and role from the server's `self` push.

- "Facilitation" shows the step to everyone. For an owner it holds these controls:
  - a radio group "Step" and the button "Next step"
  - a "Timer minutes" field with "Start timer", "Add a minute", and "Stop timer"
  - a "Follow me" toggle with `aria-pressed`
  - the checkbox "Hold hotspots until the problems step"
- While the hold runs and the step comes before "Problems and opportunities", the palette offers no hotspot kind to anyone but the owner.
- "Vote" lets an owner set "Votes each", from 1 to 10 and 2 by default, then "Start vote", "Reveal votes", and "End vote". Others read the vote state and the voter count.
- During a vote, Pain points shows the votes left. An owner or editor gets "Vote for {text}" on each hotspot and opportunity, and "Take back a vote from {text}" once they hold one. A viewer gets no vote control.
- Before the reveal each person sees only their own votes. After it the list ranks the items by votes, and the board shows a count on each.
- Pain points shows "{n} open of {m} hotspots". Each hotspot row shows "Open" or "Resolved", and for an editor "Mark {text} resolved" or "Reopen {text}".
- "Progress" shows "Validated events: {n} of {m}" with a progress bar, and "Open hotspots: {n} of {m}".
- "People" lists each recorded person with their pin count, the person first. It lists no agents. The checkbox "Show author names" hides or shows the author names on this page only.
- With follow-me on, every other page follows the narrator's view and the strip reads "Following {name}" with "Stop following". After a stop it offers "Follow {name}".
- When the timer runs out, the live region announces "Time is up".
- The owner's checkbox "Hide reactions during the vote" hides the emoji reactions from every page while a vote is open. The Vote section then reads "Reactions stay hidden until the facilitator reveals the votes." (ADR-0206).
- Each sticky draws its emoji reactions as pills with counts along its bottom line, right of the name and left of the pins. On a hotspot or opportunity they turn with the diamond. Those that do not fit fold into a "+N" pill, and the person's own draw pale blue. The Stickies list names them in text, such as "Reactions: 👍 3" (ADR-0206).
- The board draws the author name, the tick, the vote count, and the pins only for stickies on screen. It redraws them only when a sticky's badge key changes.
- "Wrap-up check" lists four rows, each with "Met" or "Not met" and an icon. The rows count the events against 100 to 200, the hotspots, and the external systems. The last reads "Someone asked the room “What is missing?”". Only an owner gets that last row as a checkbox, which writes `askedMissing` (ADR-0193).
- The side column reads the dock's height, so a dock that wraps to two rows never covers an open panel.

## Chat

The **Chat** button opens the chat panel (ADR-0035). Chat runs in the space of the proximity service that voice shares, through `proximity-client` (ADR-0213).

- The panel notes that everyone on the canvas can read chat.
- It lists the messages of the space within 1,000 canvas units of the person's position, oldest first, in a log region. It shows at most 200. In nearby voice the position is the voice icon, and otherwise the view centre (ADR-0218).
- A person shows by their presence name. An agent shows its name and the "Agent" badge. A person whom the service shows with no name reads as "Someone".
- Enter sends the message from the person's position. Shift+Enter adds a line.
- The view centre clamps each coordinate to 1e10, so a far pan at minimum zoom still sends a valid point (ADR-0101). The panel sends it clamped to 1e9, the reach of the service.
- Under the field, a counter shows "N characters left" of 500 code points, counted after a trim (ADR-0053).
- Past 500, the counter shows "N characters over", and the field sets `aria-invalid`.
- The field's `aria-describedby` names the note, the counter, and any error.
- A refusal shows "Message is empty or too long", "Too many messages. Wait a moment.", or "Chat is unavailable".
- The panel renders text as text, never as HTML.
- The SDK keeps the messages of the space, and a rejoin brings those the page missed. The panel reads that list again on each new message.
- Before the first join, the panel reads "Connecting to chat". Without the service, or after the person loses access, it reads "Chat is unavailable" and turns **Send** off. The rest of the page still works.

## Voice

The **Voice** button opens the voice panel (ADR-0213).

- The panel notes that voice carries the audio to the people in voice near the person's icon, and that nobody records it.
- **Test headphones** plays a soft tone for 2 s that moves from the left ear to the right, in its own audio context. It works in voice or out of it, and never reaches the voice service. A polite live region says when it starts and ends. A tip recommends wired headphones until the person hides it, which local storage keeps (ADR-0218).
- In nearby voice, **Move voice** puts the icon in the view, and a radio group sets the own icon's colour on this screen.
- **Join voice** asks for the microphone. Nothing asks for it before.
- After join, the panel shows **Mute** with `aria-pressed`, **Leave voice**, and the "Talking with" list of the people this browser hears. An empty list reads "Nobody nearby in voice".
- The proximity service picks the nearest 20 voices within 1,000 canvas units of the person's voice icon, and ends a voice past 1,200 units. The SDK places each voice by its distance.

### Voice icons

Each person in nearby voice shows as a person seen from above, with their username below (ADR-0218, ADR-0239). A username longer than 20 code points shows 19 and an ellipsis.

- The page sends the own icon as the awareness field `voice`, through the pacer of ADR-0209. Other pages ease each icon over 300 ms, or place it at once with reduced motion.
- On join, the page places the icon in the view, beside the icons already there. The icon stays put while the view moves. Group and direct voice send a null `voice`, so the icon leaves the board.
- The own icon's button, "Your voice position", takes a drag, the arrow keys (10 units), and Shift with an arrow (50 units). A drag never moves or selects a sticky. After a move, a polite message names the people near the icon.
- While the own icon is out of view, the button "Your voice position is out of view. Show it" sits on the board edge, clear of the floating panels. It centres the view on the icon and focuses it.
- Each viewer gives each person the palette colour the fewest nearby icons wear, and keeps it for the session. The own choice stays in local storage under `event-storming.voice-colour`.
- A facing cone of 50 degrees holds 9 lines. They light together while the person speaks, and reach further for a louder voice. A pulse runs out along them, except with reduced motion. The cones read `chat.speaking` and `chat.level` of SDK 0.90.0, contract 1.1.0, on each frame (ADR-0219).
- Q and E turn the own icon in steps of 15 degrees, and so does a drag of the handle on its front edge. Each turn calls `chat.face(degrees)`, and leaving voice calls `chat.face(null)`. A polite message names the new heading. Other pages draw a person by `person.facing` from the service, or else by their awareness heading.
- A failure shows "Microphone blocked", "Voice is full", or "Voice is unavailable". Leaving the page leaves voice.
- Without the service, or without the settings on the sync server, the panel reads "Voice is unavailable right now. Everything else on the board still works." and turns **Join voice** off. The page tries again in the background.
- While the person is in voice, a microphone button sits before **Share** in the header (ADR-0222). Its `data-state` is `live`, `muted`, or `lost`, and it carries the class `mic-speaking` while the person talks. Its accessible name says the state and what a select does, such as "Microphone on, broadcasting to people near you. Mute". A select mutes, unmutes, or retries a stopped microphone. `VoiceSwitch.sideSpace()` gives the side space of a conversation voice, for its speaking list.
- While the person is in voice, a join or a leave by another person plays a soft chime (ADR-0223). A polite message goes with it, such as "Bob joined voice". A switch with the role `switch`, **Join and leave sounds**, sits in the **Voice** panel. It is on by default, and `localStorage` key `event-storming.voice-cues` holds `off` when it is off.
- A service may speak another major version of the contract, which the SDK names `contract-mismatch`. The **Voice** and **Chat** panels then read "Voice and chat need an update before they work again. Tell the person who runs this board's server. Everything else on the board still works." The page still tries again in the background (ADR-0219).
- A person who loses access to the canvas leaves the space at once, because the sync server removes them.

## Network

`connectCanvas` opens one Hocuspocus provider per page on an explicit `HocuspocusProviderWebsocket` that holds the reconnect settings. The document name is the canvas id. The provider calls the token function after each socket opens, so a renewal runs only when the sync server is reachable.

The sharing, agent token, history, and proximity ticket routes run on the sync server at `VITE_API_URL`, under `/api/v1/canvases/{canvasId}`. The presence and history pushes arrive over the provider as stateless messages. Voice and chat run in the proximity service, through `proximity-client` (ADR-0213).

## Modules

| Export | File | Contract |
|--------|------|----------|
| `CanvasPage` | `src/CanvasPage.tsx` | Props `canvasId`, `session`, optional `shareApi`, optional `historyApi`, and optional `proximity` with `api` and `accessToken`. Without `proximity` it shows no "Voice" or "Chat" button. Renders the page contract, the access states, the presence list, and the view controls. Without `historyApi` it shows no "History" button. |
| `PresenceList`, `AgentBadge` | `src/PresenceList.tsx` | Props `actors` (`PresenceActor[]`) and `fullNameOf(subject)`. Renders the "People on this canvas" list. A person's tooltip reads the username, with the full name in brackets when the page knows it (ADR-0239). `AgentBadge` renders the "Agent" text badge. |
| `useFullNames(session, self)`, `fullNamesOf(peers, self)` | `src/useFullNames.ts` | The full names of the people on the board by subject, from the stamped awareness users and the self message (ADR-0239) |
| `isTouchOnly(read)`, `sharesPointer(type)`, `visibleCentre(canvas, visual)` | `src/touchCursor.ts` | The touch-only test, the touch filter, and the centre of the shown canvas for the cursor (ADR-0238) |
| `HistoryPanel`, `relativeTime(iso, now)`, `MAX_CATCH_UP_PAGES` | `src/HistoryPanel.tsx` | Props `api` (`HistoryApi`), optional `onHistory(listener)`, optional `now` clock, optional `onOpen()`, called on each opening (ADR-0040), optional `onStatus(listener)` (ADR-0070), and optional `agentBatches`, a node shown above the entries (ADR-0197). Renders the "History" button and panel. `relativeTime` words the age of an ISO time. `MAX_CATCH_UP_PAGES` caps the pages of one catch-up (ADR-0095). |
| `ChatPanel` | `src/ChatPanel.tsx` | Props `space` (`ProximitySpace`), `position()`, optional `nameOf(userId)`, optional `now` clock, and optional `onSend()`, called with no text after an accepted message (ADR-0041). Renders the "Chat" button and panel (ADR-0213). |
| `VoicePanel` | `src/VoicePanel.tsx` | Prop `manager` (`VoiceManager`), optional `switcher`, `conversations`, `board` (`VoiceBoard`), and `playTest`. Renders the "Voice" button and panel. The SDK plays the audio, so the page renders no `audio` element. |
| `createVoiceBoard(options)` | `src/voiceBoard.ts` | Takes the session, the nearby `VoiceManager`, a `SpeakingSource`, `announce`, `visibleArea()`, `centreOn(point)`, and optional `facing`. Returns `position()`, `moveHere()`, `showOwn()`, `onOwnMove(spot, done)`, `chooseColour(colour)`, `state()`, `subscribe(listener)`, `attach(layer)`, and `destroy()` (ADR-0218). |
| `createVoiceIconLayer(options)` | `src/voiceIconLayer.ts` | The PixiJS layer of the icons above the stickies, with the own icon's button and the edge marker. Returns `setIcons`, `setSpeaking`, `setView`, `tick()`, `hits(point)`, `focusOwn()`, and `destroy()`. |
| `speakingFromSpace(space)` | `src/speaking.ts` | A `SpeakingSource` of `{speaking, level(userId)}` from `chat.speaking` and `chat.level`. `faceIn`, `facingOf`, and `canFace` wrap `chat.face` and `person.facing`. |
| `playHeadphoneTest(createContext?)` | `src/headphoneTest.ts` | Plays the stereo test sound. Returns `done` and `stop()`. |
| `createVoiceManager(space)` | `src/voice.ts` | Takes a `ProximitySpace`. Returns `join()`, `setMuted(muted)`, `leave()`, `state()`, and `subscribe(listener)`. The phases are `idle`, `joining`, `joined`, `error`, and `unavailable`. The joined state holds `muted`, `talking`, and `heard`. `talking` lists the people whose voices this browser plays now, and `heard` holds true when that list is not empty. `isVoiceHeard(state)` reads `heard`. `onceVoiceHeard(manager, listener)` calls the listener the first time `heard` holds true, and returns the unsubscribe (ADR-0213). |
| `createProximityApi(baseUrl, canvasId, getToken, doFetch?)` | `src/proximity.ts` | Returns a `ProximityApi` with `ticket()`, which posts to `/proximity/ticket`. Throws `ProximityApiError` with the status of a refusal, or status 0 for a failed call or a body of a bad shape. |
| `createProximitySpace(options)` | `src/proximity.ts` | Takes `api`, `accessToken`, `position()`, and optional `joinSpace` and `retryMs`. Returns `status()`, `chat()`, `subscribe(listener)`, `connect()`, `move(point)`, and `close()`. The status is `off`, `joining`, `on`, `unavailable`, or `closed`. Voice and chat share the one space. While in it, the page sends the position every `PROXIMITY_MOVE_INTERVAL_MS`, 250 ms, when it moved, clamped to 1e9. A failed join tries again after 5 s, doubling to a minute. A 401, 403, or 404 of the ticket route, or a removal by the service, closes it for good (ADR-0213). |
| `createTutorialProgressApi(baseUrl, canvasId, getToken, doFetch?)` | `src/tutorialProgressApi.ts` | Returns a `TutorialProgressApi` with `load()` and `save(record)` on `/tutorial-progress`. `load()` resolves null on 204. Throws `TutorialProgressApiError` with the status of a refusal, or status 0 for a body that is not JSON. |
| `createHistoryApi(baseUrl, canvasId, getToken, doFetch?)` | `src/historyApi.ts` | Returns a `HistoryApi` with `listHistory({ before?, limit? })`. The limit defaults to `HISTORY_PAGE_SIZE` (50). Throws `HistoryApiError` with the status and code of a refusal, or status 0 and `bad-shape` for a body that fails the schema check. |
| `isHistoryEntry(value)`, `isActorKind(value)` | `src/historyApi.ts` | Check an entry against the `HistoryEntry` schema, and an actor kind against `human` and `agent` |
| `HistoryEntry`, `HistoryPage`, `HistoryActor`, `HistoryAction`, `HistoryQuery`, `ActorKind` | `src/historyApi.ts` | The history shapes of the OpenAPI file |
| `UserMenu` | `src/UserMenu.tsx` | Prop `session` (`AuthSession`). Renders the "Account" menu. |
| `AgentNotice`, `AGENT_NOTICE_MS` | `src/AgentNotice.tsx` | Props `batches`, `nameOf(author)`, and `announce(message)`. Renders the notice for a new agent batch, which fades after 5,000 ms (ADR-0197). |
| `AgentBatchList` | `src/AgentBatchList.tsx` | Props `batches`, `nameOf(author)`, `canEdit`, `onShow(info)`, and `onUndo(info, label)`. Renders the "Agent batches" section of the History panel (ADR-0197). |
| `useAgentBatches(doc)`, `batchSummary(info)` | `src/agentBatches.ts` | The agent batches of `listAgentBatches`, newest first, following every change to the four object roots. `batchSummary` reads what a batch added, such as "3 stickies, 2 lanes, and 6 connectors" (ADR-0197). |
| `fitText(text, room, baseSize, measure)`, `wrapText`, `createTextMeasure`, `approximateMeasure`, `lineHeightOf`, `MIN_FONT_SIZE`, `MIN_LABEL_FONT_SIZE`, `ELLIPSIS` | `src/stickyText.ts` | The fit rule of ADR-0199. Returns the lines to draw and their font size. |
| `textFrame(style)`, `AUTHOR_ROW_HEIGHT` | `src/stickyStyles.ts` | The label room in the shape's own frame: `x`, `y`, `width`, `textTop`, and `textHeight`, clear of the outline and the author row (ADR-0199). |
| `PIVOTAL_LINE_COLOUR`, `PIVOTAL_LINE_WIDTH`, `PIVOTAL_DASH`, `PIVOTAL_DASH_GAP`, `drawPivot(pivot, box, culled, scale)`, `laneTabLeft(railRight)`, `LANE_TAB_LEFT` | `src/boardLayers.ts` | The dashed boundary line and the lane tab place of ADR-0199. |
| `ExportImageDialog`, `ExportSource`, `downloadBlob(blob, fileName)` | `src/ExportImageDialog.tsx` | Props `source` (the board input, the selected ids, and the visible canvas rectangle), `onClose`, and optional `rasterise` and `save`. Renders the **Export image** dialog of the board menu (ADR-0203). |
| `exportBoardImage(input, options, rasterise?, onProgress?)`, `pngFromScene`, `sceneMeasures()`, `sizeProblem(width, height)`, `imageFileName(name, format)`, `MAX_EXPORT_SIDE`, `MAX_EXPORT_PIXELS`, `STRIP_PIXELS` | `src/boardImageExport.ts` | Exports PNG or SVG through the shared renderer. A PNG draws in strips of at most 4,000,000 pixels. A picture past 16,384 pixels a side or 64 megapixels throws `ImageTooLargeError` (ADR-0203). |
| `ExportPdfDialog` | `src/ExportPdfDialog.tsx` | Props `source`, `formatLabel`, `onClose`, and optional `loadFonts`, `exportPdf`, and `save`. Renders the **Export PDF** dialog: the layout, paper, orientation, print size, area, parts, and cover. It shows the page count and refuses past 100 pages (ADR-0208). |
| `exportBoardPdf(input, options, load?, onProgress?)`, `pdfFromPoster`, `posterMeasures`, `posterFileName(name)`, `resetPosterFonts()` | `src/boardPdfExport.ts` | Writes the poster pages as one PDF through `jspdf` and `svg2pdf.js`, loaded on demand. It embeds Inter as Identity-H with a ToUnicode map, so the text stays searchable (ADR-0208). |
| `ExportReportDialog`, `exportBoardReport(doc, choice, makeImage?)`, `reportImageFromBoard`, `REPORT_IMAGE_SIDE` | `src/ExportReportDialog.tsx` | Renders the **Export report** dialog. Saves the Markdown report with a PNG of the board at most 3,000 pixels a side, or the CSV with a byte order mark (ADR-0208). |
| `AreaField`, `PartsField`, `useDialogFocus(box)`, `dialogKeys(event, box, close)`, `areaOf`, `PARTS` | `src/ExportImageDialog.tsx` | The area and parts fields and the focus trap that the three export dialogs share (ADR-0208) |
| `ExpiryField` | `src/ExpiryField.tsx` | Props `id`, `value`, and `onChange(value)`. Renders "Ends after" with its caution or warning (ADR-0197). |
| `EXPIRY_CHOICES`, `DEFAULT_EXPIRY`, `ExpiryChoiceId`, `expiryWarning(id)`, `timeLeftText(expiresAt, now?)`, `isLongLived(expiresAt, now?)` | `src/tokenExpiry.ts` | The eleven token lifetimes and their warnings, the time-left text such as "ends in 5 hours", and the more-than-90-days check (ADR-0197) |
| `RenewalForm`, `TokenStatusBadge`, `tokenStatus(token, now?)`, `expiryLine(token, now?)`, `dateText(iso)` | `src/TokenRenewal.tsx` | The Rotate and Regenerate form, the status badge, and the three states of a token: active, expiring soon in its last 48 hours, and expired. The Share panel and the **Agent tokens** page share them (ADR-0211). |
| `AgentTokensPage` | `src/AgentTokensPage.tsx` | Props `api` (the `me` call and `TeamAgentTokenApi`) and optional `account`. Renders the **Agent tokens** page (ADR-0194). |
| `TeamAgentTokenApi`, `TeamAgentToken`, `AgentTokenBoard`, `TeamTokenRequest`, `IssuedTeamToken` | `src/teamApi.ts` | `createTeamApi` also returns `listAgentTokens`, `issueTeamToken`, `revokeAgentToken`, and `rotateAgentToken` on `/api/v1/team/agent-tokens` (ADR-0211). Only `IssuedTeamToken` holds the secret `token`. |
| `SharePanel` | `src/SharePanel.tsx` | Prop `api` (`ShareApi`), optional `onInvite()`, called with no email after an accepted invite (ADR-0040), and optional `canvasId` for the copy button (ADR-0197). Renders the "Sharing" section. |
| `startAuth(client, location, replacePath, now?, isOnline?)` | `src/auth.ts` | Resolves an `AuthSession` (`username`, `getAccessToken(options?)`, `currentAccessToken()`, `signOut()`), or null when the page leaves for the identity provider. Throws `SignInError` when the callback fails. |
| `RenewalError`, `endsSession(error)`, `TokenOptions`, `RENEWAL_MARGIN_MS` | `src/auth.ts` | A failed renewal with its `offline` and `ended` flags, the session-ending code check, the `forceRenewal` option, and the 30,000 ms margin |
| `safeReturnPath(value)`, `displayName(username)`, `CALLBACK_PATH` | `src/auth.ts` | The return path check, the 64-character name cut, and `/auth/callback` |
| `IdentityClient`, `AuthUser`, `AuthSession` | `src/auth.ts` | The seam between `startAuth` and `oidc-client-ts`. `IdentityClient.renew()` fetches a fresh token. Tests stub `IdentityClient`. |
| `createOidcClient(config)` | `src/oidcClient.ts` | Config `authority`, `clientId`, and `origin`. Returns an `IdentityClient` on a `UserManager`. |
| `createShareApi(baseUrl, canvasId, getToken, doFetch?)` | `src/shareApi.ts` | Returns a `ShareApi` with `listAccess`, `putInvite`, `deleteInvite`, `removeMember`, `listAgentTokens`, `issueAgentToken`, `revokeAgentToken`, `rotateAgentToken`, and the optional `listTeamTokens`. Throws `ShareApiError` with the status and the `error` code of a refused call. |
| `AgentToken`, `AgentTokenRequest`, `IssuedAgentToken` | `src/shareApi.ts` | The agent token shapes of the OpenAPI file. Only `IssuedAgentToken` holds the secret `token`. |
| `apiBaseFromSyncUrl(syncUrl)` | `src/shareApi.ts` | Turns `ws:` into `http:` and `wss:` into `https:`, and keeps the origin |
| `StickyScene` | `src/StickyScene.tsx` | Props `stickies`, optional `onMove(id, position)`, optional `onViewReady(controls)`, and optional `onScaleChange(scale)`. Draws each sticky in its kind style with PixiJS, applies the view, and culls. `onViewReady` gets `SceneNavigation` once the scene runs, and `null` when it stops. `SceneNavigation` holds the `SceneControls` (`panBy(dx, dy)` in screen pixels, `zoomBy(factor)`, `reset()`) and `centreOnSticky(id)`. Renders the "Canvas view" region and handles its keys. `onScaleChange` gets the scale at the start and after each change. A sticky with a note shows the "T" tag. |
| `viewKeyPan(key, shift)`, `VIEW_PAN_STEP`, `VIEW_PAN_STEP_LARGE` | `src/StickyScene.tsx` | The `{ dx, dy }` pan of an arrow key, or null for any other key. 50 and 200 screen pixels. |
| `NOTE_MARKER_LABEL`, `noteMarkerRect(style)` | `src/StickyScene.tsx` | `"T"`, and the 16 px square of the tag in the node's own pixels, in the top-right corner of the label area |
| `CanvasJsonControls` | `src/CanvasJsonControls.tsx` | Props `doc`, `canvasId`, and optional `readOnly`. Renders the "Canvas file" group, runs export and import, and shows the status or alert. With `readOnly` it offers export only. |
| `ZoomControls` | `src/ZoomControls.tsx` | Props `scale`, `ready`, `onZoomIn`, `onZoomOut`, and `onReset`. Renders the "Zoom" group and the "Zoom level" output. Buttons stay disabled while `ready` is false. |
| `viewport` functions | `src/viewport.ts` | `screenToWorld`, `worldToScreen`, `panBy`, `zoomAt`, `visibleRect`, and `centreOn(view, point, width, height)`, which keeps the scale. `viewCentre(view, width, height)` clamps each coordinate to the chat limit, 1e10 (ADR-0101). Constants `MIN_SCALE` (0.1), `MAX_SCALE` (4), and `DEFAULT_VIEWPORT`. No PixiJS or DOM dependency. |
| `isVisible`, `labelsVisible`, `CULL_MARGIN`, `LABEL_MIN_SCALE` | `src/sceneCulling.ts` | `isVisible(rect, bounds, scale)` tests overlap with a margin of 100 screen pixels. `labelsVisible(scale)` is true at or above 0.5. No PixiJS dependency. |
| `StickyEditForm` | `src/StickyEditForm.tsx` | Props `sticky`, `formatKinds`, `onSave(patch)`, and `onCancel()`. Renders the "Edit sticky" form. `patch` is a `StickyPatch` that holds only the changed fields. |
| `KindSelect` | `src/KindSelect.tsx` | Props `id`, `value`, `kinds`, and `onChange(kind)`. A `select` of the given kind names in legend order. The edit menu on the board uses it as **Change kind**. |
| `createDragHandler(commit)` | `src/dragHandler.ts` | Returns a `DragHandler` with no PixiJS dependency: `start(id, origin, pointer)`, `move(pointer)` returns `{ id, x, y }` or `null`, `end(pointer)` calls `commit(id, { x, y })` once, and `activeId()`. `setSnap(snap)` passes each offset through the scene's snap unless Alt is down (ADR-0245) |
| `KindLegend` | `src/KindLegend.tsx` | Prop `kinds`. Renders the "Legend" list of those kinds from the style table, with an SVG swatch from `outlinePoints` at one tenth of the sticky size. |
| `TutorialPanel` | `src/TutorialPanel.tsx` | On the `seed-milestones` step an editor gets **Add milestones**, which writes the Big Picture milestones in one transaction (ADR-0193). Props `doc`, `readOnly`, optional `progress`, `announce(message)`, and optional `people`, `events`, and `heard`. A check reads the saved step events plus the page events since the step began. It reads `heard` from the prop or the saved progress. The panel saves when a new event name or the heard state arrives (ADR-0044). Renders the "Tutorial" button and panel with the section, the step count, title, body, a text state, and **Back**, **Start**/**Next**/**Finish**, **Skip step**, and **Restart**. `announce` writes to the page's polite live region. |
| `snapshotCanvas(doc)`, `newStickiesOfKind`, `movedSticky`, `movedStickies`, `notedStickies`, `isStepComplete`, `TUTORIAL_STEPS` | `src/tutorial.ts` | The step engine with 27 steps. The Big Picture steps follow the book from seeded milestones to the wrap-up checks (ADR-0193). A `CanvasSnapshot` holds the workshop format in its stored field `phase`, the lane count, the workshop fields `step`, `holdHotspots`, `vote`, and `askedMissing`, and each sticky `id`, `kind`, `x`, `y`, and `note`, `pivotal`, and `validated` flags, with no text. A `TutorialStep` holds `id`, `section`, `title`, `body`, and an optional `check(current, start, activity)`. A `TutorialActivity` holds `people`, `events`, and `heard`. Each event is `invite-sent`, `history-opened`, or `chat-sent`. The `voice-nearby` step checks `heard`, which holds once this browser hears another person in voice (ADR-0040, ADR-0041, ADR-0213). |
| `createTutorialProgress(subject, canvasId, storage?)`, `clearAllTutorialProgress(storage?)`, `TUTORIAL_KEY_PREFIX` | `src/tutorialProgress.ts` | The progress store with `load()`, `save(progress)`, and `clear()`. A `TutorialProgress` holds `stepId`, `start`, `events`, and `heard`, saved as version 3 (ADR-0044). `distinctEvents(value)` keeps each known event name once. Every call does nothing without a working storage. `parseProgressRecord(value)` checks a parsed record, such as a server record. A record for a removed step id maps to its nearest new step, and an older start with no lanes or workshop fields still parses (ADR-0193). `pullTutorialProgress(local, api, timeoutMs?)` writes the server record to the browser copy within 2 s, or uploads the browser record when the server holds none. It never rejects. `createSyncedTutorialProgress(local, api)` saves to both, one server call at a time with the latest record last (ADR-0045). |
| `usePanelFocus(open, close)` | `src/usePanelFocus.ts` | Returns `PanelFocus`: the `heading` and `toggle` refs and `handleKeyDown`. Focuses the heading on open. Escape calls `close` and focuses the toggle. |
| `FormatSelect`, `useFormat(doc)` | `src/FormatSelect.tsx` | Props `id`, `value`, `disabled`, and `onChange(format)`. A radio group "Workshop format" of the formats in `FORMATS` order. `useFormat` returns the canvas workshop format and follows each update (ADR-0198). |
| `createCanvasListApi(baseUrl, getToken)` | `src/canvasListApi.ts` | `list()` reads `GET /api/v1/canvases`. Each `CanvasEntry` holds `format`, read from `format` or, from an older server, `phase`. A home page card shows the format label (ADR-0198). |
| `PainPointsPanel`, `sortHotspots(stickies)` | `src/PainPointsPanel.tsx` | Props `stickies` and `onSelect(id)`. Renders the "Pain points" button and panel. `sortHotspots` keeps the hotspots and opportunities, sorted by `y`, then `x`, then `id`. |
| `KindPicker` | `src/KindPicker.tsx` | Props `id`, `label`, `value`, `kinds`, and `onChange(kind)`. A button with role `combobox` and a `listbox` popup named by `label`. The button and each option show the tool rail swatch to the left of the kind name. Focus stays on the button, and `aria-activedescendant` marks the active option. Arrow keys, Home, End, Enter, Space, Tab, and type-ahead choose. Escape closes the list and stops there. The **Stickies** palette and the edit form use it (ADR-0188). |
| `PivotalPanel`, `sortPivotal(stickies)` | `src/PivotalPanel.tsx` | Props `stickies` and `onSelect(id)`. Renders the "Pivotal events" button and panel (ADR-0190). |
| `StructurePanel` | `src/StructurePanel.tsx` | Props `lanes`, `frames`, `readOnly`, callbacks to rename, go to, and delete each lane and frame (ADR-0190), and optional `onTidyUp()` (ADR-0197). |
| `useBoardObjects(doc)` | `src/boardObjectStore.ts` | Returns `{ lanes, frames, connectors }`. Each list keeps its object until its own root changes (ADR-0190). |
| `useItems(doc)`, `createItemStore(doc)` | `src/itemStore.ts` | Returns the board items bottom to top in `compareItems` order. A change reads again only the entries it touched, so an unchanged item keeps its object. It never creates the `items` root (ADR-0240). |
| `createItemLayer({ invalidate, selectedColour })`, `ITEM_HANDLE_SIZE` | `src/itemLayer.ts` | The PixiJS container `items` above the stickies. One node per item draws on first show and again only when its object changes. Nodes outside the culled area hide. It draws the selection outline, the resize handle of a single unlocked item, the lock mark, the live stroke, and hides strokes under the eraser (ADR-0241, ADR-0242). |
| `createItemController(deps)`, `listenForItemTools(canvas, controller, toCanvas)`, `ITEM_TOOLS`, `TEXT_SIZES` | `src/itemTools.ts` | The tools `select`, `pen`, `highlighter`, `eraser`, `shape`, `text`, `sticky`, and `connector`, the item selection, the next item's style, and the open editor. Each write is one undo step. The listener sits on the window in the capture phase after the touch listener, so a second finger ends a stroke and pans. With `?hooks=1` the page sets `window.__boardConnectors()`, `window.__boardStickies()`, and `window.__boardItems()` to `listItems(doc)` for browser specs (ADR-0242). |
| `ItemToolbar`, `ItemEditor` | `src/ItemToolbar.tsx`, `src/ItemEditor.tsx` | The toolbar "Item style" with 12 swatches, the 8 shapes, 3 text sizes, **Lock** or **Unlock**, **Bring to front**, and **Delete**. The editor is a textarea "Item text" over the item's text box, with `maxLength` 2,000. Blur, Escape, or Ctrl or Cmd with Enter writes it. An empty free text goes (ADR-0241). |
| `ConnectorBar`, `ArrangeMenu` | `src/ItemToolbar.tsx`, `src/ArrangeMenu.tsx` | The toolbar "Connector style" with the groups **Line** and **Heads**, the text field "Connector label" of up to 120 characters, and **Delete**. The select "Arrange" offers the nine layout actions and turns off each one that needs more boxes than the selection holds. The item toolbar and the selection bar both hold it (ADR-0243, ADR-0246). |
| `snapOffset(moving, offset, targets, tolerance, grid)`, `boundsOf(boxes)`, `SNAP_DISTANCE`, `SNAP_GRID` | `src/snapping.ts` | Moves a drag offset so the moving box's edge or centre meets a target's within 6 screen pixels. Each axis snaps on its own. With the grid on, an axis that meets no target snaps to 24 pixels. It returns the guides to draw (ADR-0245). |
| `useWorkshop(doc)`, `useSelf(session)` | `src/workshopStore.ts` | `useWorkshop` returns the workshop state, the ballots, the pins, and the people. Each part keeps its object until its own root changes. `useSelf` returns the server's `self` message, or null until it arrives (ADR-0191). |
| `WorkshopPanel`, `WorkshopStrip` | `src/WorkshopPanel.tsx`, `src/WorkshopStrip.tsx` | The Workshop dock panel and the top-bar step strip |
| `GuidePanel`, `GrammarLegend`, `progressText` | `src/GuidePanel.tsx` | The Guide dock panel of the current format, its grammar legend as an ordered list, and its progress words (ADR-0207) |
| `authorColour(subject)`, `initialsOf(name)` | `src/authorColour.ts` | One of ten dark colours from a hash of the subject, and one or two initials for a pin avatar |
| `badgeKey`, `drawBadges` | `src/stickyBadges.ts` | A digest of a sticky's workshop badges, and the draw of the author name, the tick, the vote count, and the pins. The scene redraws only when the key changes. |
| `createFollowSender` | `src/followSender.ts` | Sends the narrator's view at most once per 150 ms, with the latest view last |
| `templateFromSearch(search)`, `useTemplateSeed(doc, template, canSeed)` | `src/templateSeed.ts` | Reads a known template id other than `blank` from a `/new` query. Writes the template once to an empty board when `canSeed` holds. A board that holds anything at that first chance never gets it (ADR-0193). |
| `RephraseToggle`, `WrapUpSection` | `src/RephraseToggle.tsx`, `src/WrapUpSection.tsx` | The **Rephrase** toggle of the edit menu, and the **Wrap-up check** section of the Workshop panel |
| `drawRephraseBadge` | `src/rephraseBadge.ts` | Draws the flag of a sticky marked to rephrase, below its top-left corner |
| `KIND_GUIDES` | `src/kindGuide.ts` | `Record<StickyKind, string>`. Two or three lines per kind: its meaning, how to name it, and its colour and shape. The tool rail shows each guide as a tooltip to the right of the rail and as the button's description (ADR-0188). |
| `STICKY_STYLES` | `src/stickyStyles.ts` | `Record<StickyKind, StickyStyle>` in legend order. `StickyStyle` holds `name`, `fill`, `width`, `height`, `rotation` in degrees, and `outline`, a `StickyOutline`. |
| `outlinePoints(style)`, `OUTLINE_INSET`, `OUTLINE_RADIUS` | `src/stickyStyles.ts` | The outline polygon as a flat `[x0, y0, x1, y1, ...]` list in sticky pixels, before the turn. PixiJS and SVG both read it. The inset is 20 px and the corner radius 16 px. |
| `STICKY_TEXT_COLOUR` | `src/stickyStyles.ts` | `"#1a1a1a"` |
| `styleForKind(kind)` | `src/stickyStyles.ts` | Returns the style of a kind id. Any other value returns the domain-event style. |
| `connectCanvas(canvasId, url, getToken, options?)` | `src/session.ts` | Returns a `CanvasSession`: `doc`, `status`, `access`, `unsyncedChanges`, `presence`, `onStatus(listener)`, `onAccess(listener)`, `onUnsyncedChanges(listener)`, `onPresence(listener)`, `onHistory(listener)`, and `destroy()`. `getToken` is a `TokenSource`. `options` (`ConnectOptions`) takes a provider factory, an event target, an online check, a document, and a local store with its loaded copy. Tests pass stubs. |
| `openCanvas(canvasId, url, getToken, store, options?)` | `src/session.ts` | Loads the local copy from `store` into a new document, then calls `connectCanvas`. Resolves the `CanvasSession`. |
| `createLinkProvider(config)` | `src/session.ts` | Builds the socket with `maxDelay` and `messageReconnectTimeout`, attaches a `HocuspocusProvider` to it, and returns a `LinkProvider` with `provider`, `socket`, `connect`, `disconnect`, `authenticate`, `setAwarenessField`, and `destroy` |
| `MAX_RECONNECT_DELAY_MS`, `DEAD_LINK_TIMEOUT_MS`, `HEARTBEAT_INTERVAL_MS` | `src/session.ts` | 5,000, 10,000, and 4,000 ms |
| `INVALID_UPDATE_REASON`, `DenialReason` | `src/session.ts` | `"invalid-update"`, and the denial reasons `canvas-limit`, `forbidden`, `invalid-token`, `invalid-update`, `origin`, and `unknown` |
| `parseStatelessMessage(payload)`, `StatelessMessage`, `PresenceActor` | `src/session.ts` | Reads a `presence` or `history` push, or returns null. `PresenceActor` holds `kind`, `id`, `name`, and `lastSeenAt`. |
| `ProviderConfig.onStateless` | `src/session.ts` | Optional. The provider calls it with `{ payload }` for each stateless message. |
| `ProviderConfig.onClose` | `src/session.ts` | Optional. The provider calls it on each socket or document close with `{ event: { code, reason } }`. The session reads `invalid-update` from it. |
| `createLocalStore(subject, canvasId, options?)` | `src/localStore.ts` | Returns a `LocalStore` (`databaseName`, `load(doc)`, `create(doc)`, `close()`, `clear()`), or null without IndexedDB. `load` and `create` resolve a `LocalCopy` (`lastRole`, `setRole(role)`, `close()`), or null when no copy exists or the store fails. |
| `clearLocalCopies(fallback?, options?)` | `src/localStore.ts` | Deletes every database whose name starts with `es-canvas:`. Without `indexedDB.databases()` it deletes the names in `fallback` and logs a warning. |
| `databaseName(subject, canvasId)`, `subjectFromToken(token)` | `src/localStore.ts` | `es-canvas:{encodeURIComponent(subject)}:{canvasId}`, and the `sub` claim of a token, decoded as UTF-8 (ADR-0120), or null when the claim is missing or outside 1 to 255 code points (ADR-0124) |
| `DATABASE_PREFIX`, `LOAD_TIMEOUT_MS`, `LastKnownRole` | `src/localStore.ts` | `"es-canvas:"`, 3,000 ms, and `"owner"`, `"editor"`, or `"viewer"` |
| `accessFromScope(scope)`, `accessFromFailure(reason)` | `src/session.ts` | Turn the provider's answer into a `CanvasAccess` value |
| `ConnectionStatus` | `src/session.ts` | `"connected"`, `"reconnecting"`, or `"offline"`. See "Link states". |
| `CanvasAccess`, `DenialReason` | `src/session.ts` | See "Access states" |
