---
title: "Risk: Canvas Web"
summary: "Risks that the canvas page carries."
status: "active"
version: "0.7.0"
---
# Risk - Canvas Web

**Component:** canvas-web
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-001 | Headless Chromium in CI lacks WebGL, so PixiJS fails to start | low | medium | The DOM list mirrors every sticky. Tests assert through the list. |
| R-002 | The Playwright browser drifts from the pinned `@playwright/test` | medium | medium | CI installs Chromium for the pinned version |
| CW-R1 | The main bundle holds over 500 kB, which slows the first load | high | low | See `quirks.md`. Code splitting can follow with the performance work in roadmap row 3. |
| CW-R2 | Sticky text reaches the page from other clients | medium | low | React and PixiJS render it as text only. The page never parses it as HTML. |
| CW-R5 | The access token sits in session storage, where a script on the page can read it | low | high | React renders all text as text. The page policy blocks inline scripts and foreign servers (ADR-0155). Session storage ends with the tab. |
| CW-R6 | The page hides edit controls for a viewer, but a modified client can still send updates | medium | low | The sync server opens a viewer read-only and drops every update |
| CW-R7 | Keycloak stays out of reach, so no visitor can sign in | low | high | The page shows "The app could not start." with a **Sign in again** link. A visitor with a valid stored token still opens a local copy. |
| CW-R8 | A local copy stays in the browser profile without encryption, so the next user of a shared device can read it | medium | medium | Sign-out deletes every `es-canvas:` database. Each database holds one subject only (ADR-0017). |
| CW-R9 | `y-indexeddb` 9.0.12 has had no release since 2023-11, and a Yjs release can break it | low | medium | Only `src/localStore.ts` imports it. An `idb-keyval` snapshot store can replace it behind the `LocalStore` interface. |
| CW-R10 | A user whose role dropped to viewer edits a local copy offline with a stale last known role | low | low | The server opens the user read-only on reconnect and drops the updates. The copy diverges until a `forbidden` refusal or sign-out clears it. |
| CW-R11 | Copies of canvases the user no longer opens stay in IndexedDB until sign-out | medium | low | No eviction runs. Sign-out clears every copy. |
| CW-R12 | A browser without `indexedDB.databases()` cannot list copies at sign-out | low | medium | Sign-out deletes the open canvas copy and logs a warning |
| CW-R13 | The owner copies an agent token secret to an unsafe place | medium | medium | The page shows the secret once and drops it on "Done" or close. The owner revokes a leaked token. |
| CW-R14 | A local copy that holds data the server refuses replays it on each reload, so the page stops at the reload prompt each time | low | medium | The server check spares untouched old data. Sign-out clears the copy. |
| CW-R15 | The identity provider serves an endpoint from an origin that the page policy does not name, so sign-in fails | low | medium | `VITE_CONNECT_ORIGINS` adds the origin. The browser console names the blocked request. |
