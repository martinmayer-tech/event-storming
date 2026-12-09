---
title: "Dependencies: Canvas Web"
summary: "What the canvas page depends on and what depends on it."
status: "active"
version: "0.5.0"
---
# Dependencies - Canvas Web

**Component:** canvas-web

## Upstream

| Dependency | Kind | Use |
|------------|------|-----|
| `board-model` | workspace import | `addSticky`, `listStickies`, `updateSticky`, `deleteSticky`, `isStickyKind`, `STICKY_KINDS`, `DEFAULT_STICKY_KIND`, `MAX_STICKY_TEXT_LENGTH`, and the `Sticky`, `StickyKind`, and `StickyPatch` types |
| `sync-server` | network | Hocuspocus WebSocket per canvas, and the sharing API under `/api/v1` |
| Keycloak 26.4 | network | The OpenID Connect provider at `VITE_OIDC_AUTHORITY`, with the public client `canvas-web` |
| `oidc-client-ts` | npm runtime, 3.5.0 | Code flow with PKCE, session storage, silent renewal, and sign-out |
| `@hocuspocus/provider` | npm runtime | Client side of the sync protocol |
| `yjs` | npm runtime | The local canvas document |
| `react`, `react-dom` | npm runtime | Page and controls |
| `pixi.js` | npm runtime | WebGL scene for the stickies |
| `nginx` | container image | Serves the built page on port 5173 |

## Downstream

| Consumer | Kind | Use |
|----------|------|-----|
| `src/e2e` | process | Playwright starts the Vite dev server and drives two browsers |

No component depends on Canvas Web. See `docs/dependency-graph.md` for the full graph.
