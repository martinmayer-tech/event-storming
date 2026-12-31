---
title: "Dependencies: Canvas Web"
summary: "What the canvas page depends on and what depends on it."
status: "active"
version: "0.7.0"
---
# Dependencies - Canvas Web

**Component:** canvas-web

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `board-model` | workspace import | `addSticky`, `listStickies`, `updateSticky`, `deleteSticky`, `isStickyKind`, `STICKY_KINDS`, `DEFAULT_STICKY_KIND`, `MAX_STICKY_TEXT_LENGTH`, and the `Sticky`, `StickyKind`, and `StickyPatch` types |
| `sync-server` | network | Hocuspocus WebSocket per canvas, and the sharing and agent token routes under `/api/v1` |
| Keycloak 26.4 | network | The OpenID Connect provider at `VITE_OIDC_AUTHORITY`, with the public client `canvas-web` |
| `oidc-client-ts` | npm runtime, 3.5.0 | Code flow with PKCE, session storage, silent renewal, and sign-out. `signinSilent` renews the token before a connect. |
| `@hocuspocus/provider` | npm runtime, 4.10 | Client side of the sync protocol. `HocuspocusProviderWebsocket` carries the reconnect settings. |
| `yjs` | npm runtime | The local canvas document |
| `y-indexeddb` | npm runtime, 9.0.12, pinned exactly | The local canvas copy in IndexedDB. Only `src/localStore.ts` imports it (ADR-0017). |
| `@event-storming/sync-server` | workspace dev dependency | `test/sync-link.test.ts` starts a real sync server with `createSyncServer` and signs tokens with `createTestKeys`. No runtime code imports it. |
| `react`, `react-dom` | npm runtime | Page and controls |
| `proximity-client` | file in `vendor/`, MIT | The SDK of the proximity service for voice and chat (ADR-0213). It loads on the first join. The file holds 0.90.0, of contract 1.1.0, from the pinned commit (ADR-0219). A live service of contract 1.1 or a later 1.x fits it (ADR-0220). |
| `livekit-client` | npm runtime through `proximity-client`, 2.26.3, Apache-2.0 | Carries the audio. The SDK loads it on the first voice join only. Its own dependency `machina` carries MIT or GPL, and the app uses it under MIT. |
| `pixi.js` | npm runtime | WebGL scene for the stickies. `pixi.js/unsafe-eval` replaces the code that PixiJS builds from strings (ADR-0155). |
| `nginx` | container image, 1.30.9, pinned exactly | Serves the built page on port 5173 (ADR-0154). Raise the number for each security fix. |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `src/e2e` | process | Playwright serves the built page and drives three browser engines |

No component depends on Canvas Web. See `docs/dependency-graph.md` for the full graph.
